import test from "node:test";
import assert from "node:assert/strict";
import worker from "../cloudflare/worker/worker.mjs";
import {
  hash,
  epoch,
  random,
  verifyGoogleToken,
  SESSION_COOKIE,
  CHALLENGE_COOKIE,
} from "../cloudflare/worker/auth.mjs";
import { D1 } from "./helpers/d1-fixture.mjs";
const origin = "https://stock.comunidadfortaleza.com",
  clientId = "test.apps.googleusercontent.com";
function fixture() {
  const db = new D1(),
    files = new Map();
  const env = {
    APP_ORIGIN: origin,
    GOOGLE_CLIENT_ID: clientId,
    SUNAT_MOCK: "1",
    XILIANA_DB: db,
    PRODUCT_MEDIA: {
      async put(key, data, options) {
        files.set(key, { body: data, httpMetadata: options.httpMetadata });
      },
      async get(key) {
        return files.get(key);
      },
      async delete(key) {
        files.delete(key);
      },
    },
  };
  return { db, env, files };
}
async function loginSession(f, role = "owner") {
  const id = role === "owner" ? "owner-initial" : "test-" + role,
    email =
      role === "owner" ? "fabrizziopelaez91@gmail.com" : role + "@gmail.com";
  if (role !== "owner")
    f.db.sqlite
      .prepare(
        "INSERT INTO users(id,email,name,role,created_at,updated_at) VALUES(?,?,?,?,?,?)",
      )
      .run(id, email, role, role, epoch(), epoch());
  const token = random(),
    csrf = random();
  f.db.sqlite
    .prepare("INSERT INTO auth_sessions VALUES(?,?,?,?,?)")
    .run(await hash(token), id, csrf, epoch(), epoch() + 3600);
  return { id, email, csrf, token, cookie: SESSION_COOKIE + "=" + token };
}
function request(path, s = null, payload = undefined, extra = {}) {
  return new Request(origin + path, {
    method: payload === undefined ? "GET" : "POST",
    headers: {
      ...(s ? { Cookie: s.cookie, "X-CSRF-Token": s.csrf } : {}),
      ...(payload === undefined
        ? {}
        : { Origin: origin, "Content-Type": "application/json" }),
      ...extra,
    },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
}
async function call(f, path, s, p, headers) {
  return worker.fetch(request(path, s, p, headers), f.env, { waitUntil() {} });
}
async function jwt(claims, key, kid = "test-key") {
  const enc = (v) => Buffer.from(JSON.stringify(v)).toString("base64url"),
    unsigned = enc({ alg: "RS256", kid }) + "." + enc(claims);
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  );
  return unsigned + "." + Buffer.from(signature).toString("base64url");
}
const keypair = await crypto.subtle.generateKey(
  {
    name: "RSASSA-PKCS1-v1_5",
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: "SHA-256",
  },
  true,
  ["sign", "verify"],
);
const jwk = {
  ...(await crypto.subtle.exportKey("jwk", keypair.publicKey)),
  kid: "test-key",
  alg: "RS256",
};
const googleFetch = async () => Response.json({ keys: [jwk] });
test("support can operate business but cannot manage users or credentials", async()=>{
  const f=fixture(); try {
    const s=await loginSession(f,"cashier");
    f.db.sqlite.prepare("INSERT INTO user_role_overrides VALUES(?,'support')").run(s.id);
    for(const route of ['/api/session','/api/products','/api/sales','/api/dashboard','/api/cash','/api/customers','/api/integrations','/api/audit','/api/product-drafts']) assert.equal((await call(f,route,s)).status,200,route);
    for(const route of ['/api/users','/api/integration-credentials']) {assert.equal((await call(f,route,s)).status,403,route);assert.equal((await call(f,route,s,{})).status,403,route);}
    assert.equal((await (await call(f,'/api/session',s)).json()).user.role,'support');
    const owner=await loginSession(f,'owner');
    const create=await call(f,'/api/users',owner,{email:'supporttest@gmail.com',name:'Support test',role:'support',active:true});
    assert.equal(create.status,200);
    const list=await (await call(f,'/api/users',owner)).json();
    assert.equal(list.find(u=>u.email==='supporttest@gmail.com').role,'support');
  } finally {f.db.close();}
});
test("public catalog reveals only safe availability and preserves unknown stock", async () => {
  const f=fixture(); try {
    f.db.sqlite.exec("INSERT INTO items(sku,price_cents,on_hand) VALUES('private-1',5000,NULL),('private-2',1000,0),('private-3',1000,4); INSERT INTO products(sku,catalog_id,name,category,web_published,web_risk_ack) VALUES('private-1','XL-001','A','Gala',1,1),('private-2','ACC:1020','B','Accesorios',1,1),('private-3','CUSTOM-test','C','Gala',1,1); INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT sku,'location-main',on_hand,0 FROM items;");
    const r=await call(f,'/public/catalog-availability');
    assert.equal(r.status,200);
    assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://xilianaboutique.comunidadfortaleza.com');
    const body=await r.json(); assert.deepEqual(body.products,[{catalog_id:'XL-001',status:'unknown'},{catalog_id:'ACC:1020',status:'sold_out'}]);
    assert.equal(JSON.stringify(body).includes('private-'),false);
    f.db.sqlite.exec("UPDATE products SET archived_at=1 WHERE catalog_id='XL-001'");
    assert.equal((await (await call(f,'/public/catalog-availability')).json()).products[0].status,'archived');
  } finally {f.db.close();}
});
test("credential storage encrypts, redacts and enforces owner access", async () => {
  const f=fixture(), owner=await loginSession(f,"owner"), cashier=await loginSession(f,"cashier"), inventory=await loginSession(f,"inventory");
  f.env.CREDENTIAL_ENCRYPTION_KEY=Buffer.alloc(32,7).toString("base64");
  try {
    const secret="TEST-SECRET-DO-NOT-EXPOSE", input={provider:"culqi",environment:"test",values:{secret_key:secret,public_key:"TEST-PUBLIC"}};
    assert.equal((await call(f,"/api/integration-credentials",cashier,input)).status,403);
    assert.equal((await call(f,"/api/integration-credentials",inventory)).status,403);
    assert.equal((await call(f,"/api/integration-credentials",owner,input,{"X-CSRF-Token":"bad"})).status,403);
    assert.equal((await call(f,"/api/integration-credentials",owner,input)).status,200);
    const row=f.db.sqlite.prepare("SELECT * FROM integration_secrets WHERE field=?").get("secret_key");
    assert.equal(JSON.stringify(row).includes(secret),false);
    const key=await crypto.subtle.importKey("raw",Buffer.alloc(32,7),"AES-GCM",false,["decrypt"]);
    const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:Buffer.from(row.iv,"base64"),additionalData:new TextEncoder().encode("flexqr:v1:culqi:test:secret_key")},key,Buffer.from(row.ciphertext,"base64"));
    assert.equal(new TextDecoder().decode(plain),secret);
    assert.equal((await call(f,"/api/integration-credentials",owner,{provider:"culqi",environment:"test",values:{public_key:"CHANGED",secret_key:""}})).status,200);
    assert.equal(f.db.sqlite.prepare("SELECT ciphertext FROM integration_secrets WHERE field='secret_key'").get().ciphertext,row.ciphertext);
    assert.equal(JSON.stringify(await (await call(f,"/api/integration-credentials",owner)).json()).includes(secret),false);
    assert.equal(JSON.stringify(f.db.sqlite.prepare("SELECT * FROM audit_log").all()).includes(secret),false);
    assert.equal((await call(f,"/api/integration-credentials",owner,{provider:"bad",environment:"test",values:{token:"x"}})).status,400);
  } finally {f.db.close();}
});
test("photo-only drafts stay outside saleable catalog and complete atomically with their images", async () => {
  const f=fixture(), s=await loginSession(f,"inventory"), cashier=await loginSession(f,"cashier");
  try {
    assert.equal((await call(f,"/api/product-drafts",cashier)).status,403);
    assert.equal((await call(f,"/api/product-drafts",s,{images:[]})).status,400);
    const image={data:Buffer.from([137,80,78,71,13,10,26,10]).toString("base64")};
    const created=await call(f,"/api/product-drafts",s,{images:[image]});
    assert.equal(created.status,200);
    const {id}=await created.json(), drafts=await (await call(f,"/api/product-drafts",s)).json();
    assert.equal(drafts.length,1);
    assert.equal(f.db.sqlite.prepare("SELECT COUNT(*) n FROM products").get().n,0);
    assert.equal(f.db.sqlite.prepare("SELECT COUNT(*) n FROM items").get().n,0);
    assert.equal((await call(f,"/api/product-drafts/complete",s,{draft_id:id})).status,400);
    assert.equal(f.files.size,1);
    const payload={draft_id:id,name:"Prenda de prueba",sku:"TEST-ONLY-001",category:"Gala",price_cents:54900,quantity:null};
    assert.equal((await call(f,"/api/product-drafts/complete",s,payload)).status,200);
    assert.equal((await (await call(f,"/api/product-drafts",s)).json()).length,0);
    assert.equal(f.db.sqlite.prepare("SELECT image FROM products").get().image.startsWith("uploads/"),true);
    assert.equal(f.db.sqlite.prepare("SELECT on_hand FROM items").get().on_hand,null);
    assert.equal(f.db.sqlite.prepare("SELECT COUNT(*) n FROM product_images").get().n,1);
    assert.equal((await call(f,"/api/product-drafts/complete",s,payload)).status,409);
    assert.equal(f.files.size,1);

    // Segundo borrador completado sin ingresar SKU debe auto-generar código numérico válido
    const created2=await call(f,"/api/product-drafts",s,{images:[image]});
    assert.equal(created2.status,200);
    const {id:id2}=await created2.json();
    const resAuto=await call(f,"/api/product-drafts/complete",s,{draft_id:id2,name:"Borrador Sin SKU",category:"Bandage",price_cents:28900,quantity:1});
    assert.equal(resAuto.status,200);
    const bodyAuto=await resAuto.json();
    assert.match(String(bodyAuto.sku),/^\d{4,}$/);
  } finally {f.db.close();}
});
const claims = (nonce, overrides = {}) => ({
  iss: "https://accounts.google.com",
  aud: clientId,
  sub: "google-test-owner",
  email: "fabrizziopelaez91@gmail.com",
  email_verified: true,
  name: "Propietario de prueba",
  nonce,
  iat: epoch(),
  exp: epoch() + 300,
  ...overrides,
});

test("Portada, privacidad, términos y soporte son públicos; panel y API privados", async () => {
  const f = fixture();
  try {
    for (const route of [
      "/",
      "/privacidad",
      "/terminos",
      "/soporte",
      "/eliminar-datos",
      "/login",
    ])
      assert.equal((await call(f, route)).status, 200, route);
    const panel = await call(f, "/panel");
    assert.equal(panel.status, 302);
    assert.equal(panel.headers.get("Location"), "/login");
    for (const route of [
      "/api/products",
      "/api/users",
      "/api/sales",
      "/api/audit",
      "/api/dashboard",
      "/uploads/123.png",
      "/docs/04-CULQI.md",
    ])
      assert.equal((await call(f, route)).status, 401, route);
  } finally {
    f.db.close();
  }
});

test("PWA: manifest, service worker, iconos y CSP son servidos correctamente", async () => {
  const f = fixture();
  try {
    // 1. Manifest
    const manifestResp = await call(f, "/manifest.webmanifest");
    assert.equal(manifestResp.status, 200);
    assert.match(manifestResp.headers.get("Content-Type"), /application\/manifest\+json/);
    const manifestData = await manifestResp.json();
    assert.equal(manifestData.id, "/panel");
    assert.equal(manifestData.display, "standalone");

    // 2. Service Worker
    const swResp = await call(f, "/sw.js");
    assert.equal(swResp.status, 200);
    assert.equal(swResp.headers.get("Service-Worker-Allowed"), "/");
    assert.match(swResp.headers.get("Cache-Control"), /no-cache/);
    const swText = await swResp.text();
    assert.match(swText, /flexqr-stock-v45/);

    // 3. Icons
    const icon192 = await call(f, "/icons/icon-192.png");
    assert.equal(icon192.status, 200);
    assert.equal(icon192.headers.get("Content-Type"), "image/png");

    const icon512 = await call(f, "/icons/icon-512.png");
    assert.equal(icon512.status, 200);
    assert.equal(icon512.headers.get("Content-Type"), "image/png");

    // 4. CSP & Permissions-Policy
    const csp = swResp.headers.get("Content-Security-Policy");
    assert.match(csp, /worker-src 'self'/);
    assert.match(csp, /manifest-src 'self'/);
    assert.match(csp, /script-src[^;]*https:\/\/static\.cloudflareinsights\.com/);
    assert.match(csp, /connect-src[^;]*https:\/\/cloudflareinsights\.com/);
    const pp = swResp.headers.get("Permissions-Policy");
    assert.match(pp, /camera=\(self\)/);
  } finally {
    f.db.close();
  }
});
test("Cajero ve ventas/POS pero no caja, dashboard, usuarios, clientes o auditoría", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "cashier");
    for (const route of [
      "/api/session",
      "/api/products",
      "/api/sales",
      "/api/pos-context",
    ])
      assert.equal((await call(f, route, s)).status, 200, route);
    for (const route of [
      "/api/users",
      "/api/cash",
      "/api/dashboard",
      "/api/customers",
      "/api/audit",
      "/api/integrations",
    ])
      assert.equal((await call(f, route, s)).status, 403, route);
    for (const route of [
      "/api/users",
      "/api/products",
      "/api/inventory/count",
      "/api/products/archive",
      "/api/cash",
    ])
      assert.equal(
        (
          await call(f, route, s, {
            role: "owner",
            email: "fabrizziopelaez91@gmail.com",
          })
        ).status,
        403,
        route,
      );
  } finally {
    f.db.close();
  }
});
test("Inventario no accede a ventas, finanzas, caja ni usuarios aunque fuerce la API", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    assert.equal((await call(f, "/api/products", s)).status, 200);
    for (const route of [
      "/api/sales",
      "/api/cash",
      "/api/users",
      "/api/dashboard",
      "/api/audit",
    ])
      assert.equal((await call(f, route, s)).status, 403, route);
    assert.equal(
      (
        await call(f, "/api/sales", s, {
          items: [],
          method: "cash",
          role: "owner",
        })
      ).status,
      403,
    );
  } finally {
    f.db.close();
  }
});
test("Una operación de inventario y su actor de auditoría se guardan juntos", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    const created = await call(f, "/api/products", s, {
      sku: "AUTH-PRODUCT",
      name: "Prenda de prueba",
      category: "Gala",
      price_cents: 10000,
      quantity: 2,
    });
    assert.equal(created.status, 200);
    const audit = f.db.sqlite
      .prepare("SELECT * FROM audit_log WHERE target_id=?")
      .get("AUTH-PRODUCT");
    assert.equal(audit.actor_id, s.id);
    assert.equal(audit.actor_email, s.email);
    assert.equal(audit.action, "product.create");
    const counted = await call(f, "/api/inventory/count", s, {
      sku: "AUTH-PRODUCT",
      quantity: 4,
      version: 0,
      note: "Conteo de prueba",
    });
    assert.equal(counted.status, 200);
    assert.equal(
      f.db.sqlite
        .prepare("SELECT on_hand FROM items WHERE sku=?")
        .get("AUTH-PRODUCT").on_hand,
      4,
    );
    assert.equal(
      f.db.sqlite.prepare("SELECT COUNT(*) n FROM audit_log").get().n,
      2,
    );
  } finally {
    f.db.close();
  }
});
test("Error de auditoría revierte la operación de inventario", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite.exec(
      "CREATE TRIGGER fail_audit BEFORE INSERT ON audit_log BEGIN SELECT RAISE(ABORT,'audit unavailable'); END",
    );
    assert.equal(
      (
        await call(f, "/api/products", s, {
          sku: "ROLLBACK",
          name: "Prenda",
          category: "Gala",
          price_cents: 100,
          quantity: 1,
        })
      ).status,
      409,
    );
    assert.equal(
      f.db.sqlite.prepare("SELECT COUNT(*) n FROM products").get().n,
      0,
    );
    assert.equal(
      f.db.sqlite.prepare("SELECT COUNT(*) n FROM items").get().n,
      0,
    );
  } finally {
    f.db.close();
  }
});
test("Propietario registra y edita Gmail; desactivar revoca sesiones inmediatamente", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f),
      cashier = await loginSession(f, "cashier");
    const row = f.db.sqlite
      .prepare("SELECT * FROM users WHERE id=?")
      .get(cashier.id);
    const update = await call(f, "/api/users", owner, {
      id: row.id,
      version: row.version,
      email: row.email,
      name: "Operador",
      role: "inventory",
      active: false,
    });
    assert.equal(update.status, 200);
    assert.equal((await call(f, "/api/session", cashier)).status, 401);
    const create = await call(f, "/api/users", owner, {
      email: "authorized-test@gmail.com",
      name: "Inventario",
      role: "inventory",
      active: true,
    });
    assert.equal(create.status, 200);
    assert.equal(
      f.db.sqlite
        .prepare("SELECT actor_id FROM audit_log WHERE action=?")
        .get("user.create").actor_id,
      owner.id,
    );
  } finally {
    f.db.close();
  }
});
test("Propietario no puede bloquear su propia cuenta; base protege al último propietario", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f);
    assert.equal(
      (
        await call(f, "/api/users", owner, {
          id: owner.id,
          version: 0,
          email: owner.email,
          name: "Owner",
          role: "cashier",
          active: false,
        })
      ).status,
      400,
    );
    assert.throws(
      () =>
        f.db.sqlite
          .prepare("UPDATE users SET active=0 WHERE id=?")
          .run(owner.id),
      /último propietario/,
    );
  } finally {
    f.db.close();
  }
});
test("POST sin CSRF o desde otro origen se rechaza sin escribir", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f),
      payload = { name: "Test", email: "test@gmail.com", role: "cashier" };
    assert.equal(
      (await call(f, "/api/users", owner, payload, { "X-CSRF-Token": "wrong" }))
        .status,
      403,
    );
    assert.equal(
      (
        await call(f, "/api/users", owner, payload, {
          Origin: "https://foreign.invalid",
        })
      ).status,
      403,
    );
    assert.equal(
      f.db.sqlite.prepare("SELECT COUNT(*) n FROM users").get().n,
      1,
    );
  } finally {
    f.db.close();
  }
});
test("Sesión vencida, token inventado y cuenta desactivada no acceden", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite
      .prepare("UPDATE auth_sessions SET expires_at=?")
      .run(epoch() - 1);
    assert.equal((await call(f, "/api/products", s)).status, 401);
    assert.equal(
      (
        await call(f, "/api/products", {
          cookie: SESSION_COOKIE + "=" + random(),
        })
      ).status,
      401,
    );
  } finally {
    f.db.close();
  }
});
test("JWT de Google exige firma, audiencia, nonce, vencimiento y Gmail verificado", async () => {
  const nonce = "expected-nonce",
    valid = await jwt(claims(nonce), keypair.privateKey);
  assert.equal(
    (await verifyGoogleToken(valid, clientId, nonce, googleFetch)).email,
    "fabrizziopelaez91@gmail.com",
  );
  for (const overrides of [
    { aud: "other-client" },
    { exp: epoch() - 1 },
    { nonce: "other-nonce" },
    { email_verified: false },
    { iss: "https://attacker.invalid" },
    { email: "someone@example.com" },
  ]) {
    const invalid = await jwt(claims(nonce, overrides), keypair.privateKey);
    await assert.rejects(() =>
      verifyGoogleToken(invalid, clientId, nonce, googleFetch),
    );
  }
});
test("JWT manipulado o firmado con otra clave es inválido", async () => {
  const nonce = "nonce",
    other = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
  const bad = await jwt(claims(nonce), other.privateKey);
  await assert.rejects(
    () => verifyGoogleToken(bad, clientId, nonce, googleFetch),
    /Firma/,
  );
});
test("Inicio Google vincula sub, consume nonce y entrega cookie segura; replay se rechaza", async () => {
  const f = fixture(),
    originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const config = await call(f, "/auth/config"),
      data = await config.json(),
      challengeCookie = config.headers.get("Set-Cookie").split(";")[0],
      token = await jwt(claims(data.nonce), keypair.privateKey);
    const req = new Request(origin + "/auth/google/callback", {
      method: "POST",
      headers: {
        Origin: origin,
        Cookie: challengeCookie,
        "X-CSRF-Token": data.csrf,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ credential: token }),
    });
    const r = await worker.fetch(req.clone(), f.env, {});
    assert.equal(r.status, 200);
    assert.match(r.headers.get("Set-Cookie"), /Secure; HttpOnly; SameSite=Lax/);
    assert.equal(
      f.db.sqlite.prepare("SELECT google_sub FROM users").get().google_sub,
      "google-test-owner",
    );
    assert.equal((await worker.fetch(req.clone(), f.env, {})).status, 403);
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});
test("Gmail no registrado no crea usuario ni sesión automáticamente", async () => {
  const f = fixture(),
    originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const c = await call(f, "/auth/config"),
      d = await c.json(),
      token = await jwt(
        claims(d.nonce, {
          email: "not-registered@gmail.com",
          sub: "unregistered",
        }),
        keypair.privateKey,
      );
    const r = await worker.fetch(
      new Request(origin + "/auth/google/callback", {
        method: "POST",
        headers: {
          Origin: origin,
          Cookie: c.headers.get("Set-Cookie").split(";")[0],
          "X-CSRF-Token": d.csrf,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ credential: token }),
      }),
      f.env,
      {},
    );
    assert.equal(r.status, 403);
    assert.equal(
      f.db.sqlite.prepare("SELECT COUNT(*) n FROM users").get().n,
      1,
    );
    assert.equal(
      f.db.sqlite.prepare("SELECT COUNT(*) n FROM auth_sessions").get().n,
      0,
    );
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});
test("Botón 'Primera vez / Probar negocio' (onboarding: true) con Gmail nuevo crea empresa aislada y abre asistente", async () => {
  const f = fixture(),
    originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const c = await call(f, "/auth/config"),
      d = await c.json();
    const token = await jwt(
      claims(d.nonce, {
        email: "nuevonegocio2026@gmail.com",
        sub: "google-sub-nuevo-2026",
        name: "Lucía Fernández",
      }),
      keypair.privateKey,
    );
    const r = await worker.fetch(
      new Request(origin + "/auth/google/callback", {
        method: "POST",
        headers: {
          Origin: origin,
          Cookie: c.headers.get("Set-Cookie").split(";")[0],
          "X-CSRF-Token": d.csrf,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ credential: token, onboarding: true }),
      }),
      f.env,
      {},
    );
    assert.equal(r.status, 200);
    const body = await r.json();
    assert.equal(body.ok, true);
    assert.equal(body.onboarding, true);
    assert.equal(body.redirect, "/panel?bienvenida=1&mostrar_citas=1");

    const setCookies = r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get("Set-Cookie")];
    const sessionCookie = setCookies.find((ck) => ck.startsWith(SESSION_COOKIE + "=")).split(";")[0];
    const sessRes = await worker.fetch(
      new Request(origin + "/api/session", { headers: { Cookie: sessionCookie } }),
      f.env,
      {},
    );
    assert.equal(sessRes.status, 200);
    const sessBody = await sessRes.json();
    assert.notEqual(sessBody.company.id, "company-xiliana");
    assert.equal(sessBody.company.name, "Negocio de Lucía");
    assert.equal(sessBody.companies.some((cmp) => cmp.id === "company-xiliana"), false);
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});
test("Venta de cajero descuenta stock, registra actor y mantiene caja; reintento no duplica", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f),
      cashier = await loginSession(f, "cashier");
    assert.equal(
      (
        await call(f, "/api/products", owner, {
          sku: "SALE-001",
          name: "Prenda",
          category: "Gala",
          price_cents: 54900,
          quantity: 1,
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await call(f, "/api/cash", owner, {
          action: "open",
          amount_cents: 10000,
        })
      ).status,
      200,
    );
    const payload = {
      request_id: "ORDER-TEST-0001",
      items: [{ sku: "SALE-001", quantity: 1 }],
      method: "cash",
      received_cents: 60000,
    };
    const first = await call(f, "/api/sales", cashier, payload);
    assert.equal(first.status, 200);
    assert.equal((await first.json()).change_cents, 5100);
    assert.equal((await call(f, "/api/sales", cashier, payload)).status, 200);
    assert.equal(
      f.db.sqlite.prepare("SELECT on_hand FROM items").get().on_hand,
      0,
    );
    assert.equal(
      f.db.sqlite.prepare("SELECT COUNT(*) n FROM payments").get().n,
      1,
    );
    const cash = await (await call(f, "/api/cash", owner)).json();
    assert.equal(cash.current.expected_cents, 64900);
    assert.equal(
      f.db.sqlite
        .prepare("SELECT actor_id FROM audit_log WHERE action='sale.create'")
        .get().actor_id,
      cashier.id,
    );
  } finally {
    f.db.close();
  }
});
test("SUNAT/RENIEC: consulta DNI/RUC con Módulo 11 y emisión de Boleta B001 y Factura F001 UBL 2.1", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f),
      cashier = await loginSession(f, "cashier");
    // 1. Consulta DNI válido e inválido
    const dniOk = await call(f, "/api/lookup/identity", cashier, { doc_type: "DNI", number: "45678901" });
    assert.equal(dniOk.status, 200);
    const dniData = await dniOk.json();
    assert.equal(dniData.doc_type, "1");
    assert.equal(dniData.number, "45678901");
    assert.ok(dniData.name.length > 5);

    const dniBad = await call(f, "/api/lookup/identity", cashier, { doc_type: "DNI", number: "1234" });
    assert.equal(dniBad.status, 400);

    // 2. Consulta RUC válido (Módulo 11) e inválido
    const rucOk = await call(f, "/api/lookup/identity", cashier, { doc_type: "RUC", number: "20100070970" });
    assert.equal(rucOk.status, 200);
    const rucData = await rucOk.json();
    assert.equal(rucData.doc_type, "6");
    assert.equal(rucData.name, "SUPERMERCADOS PERUANOS SOCIEDAD ANONIMA");

    const rucBad = await call(f, "/api/lookup/identity", cashier, { doc_type: "RUC", number: "20100070979" });
    assert.equal(rucBad.status, 400);

    // 3. Crear producto y abrir caja
    await call(f, "/api/products", owner, {
      sku: "SUNAT-001",
      name: "Vestido de Gala Seda",
      category: "Largos",
      price_cents: 11800,
      quantity: 5,
    });
    await call(f, "/api/cash", owner, { action: "open", amount_cents: 10000 });

    // 4. Factura sin RUC válido debe rechazarse (400)
    const badFactura = await call(f, "/api/sales", cashier, {
      request_id: "ORDER-BAD-FACTURA",
      items: [{ sku: "SUNAT-001", quantity: 1 }],
      method: "cash",
      doc_type: "01",
      customer: "Cliente general",
      customer_doc_number: "12345678",
      received_cents: 11800,
    });
    assert.equal(badFactura.status, 400);

    // 5. Emitir Factura F001-00000001 con RUC válido y verificar UBL 2.1 + CDR + IGV 18%
    const facturaRes = await call(f, "/api/sales", cashier, {
      request_id: "ORDER-FACTURA-0001",
      items: [{ sku: "SUNAT-001", quantity: 1 }],
      method: "cash",
      doc_type: "01",
      customer: rucData.name,
      customer_doc_number: rucData.number,
      customer_address: rucData.address,
      received_cents: 11800,
    });
    assert.equal(facturaRes.status, 200);
    const factura = await facturaRes.json();
    assert.equal(factura.number_formatted, "F001-00000001");
    assert.equal(factura.sunat_status, "accepted");
    assert.equal(factura.subtotal_cents, 10000);
    assert.equal(factura.igv_cents, 1800);
    assert.equal(factura.total_cents, 11800);
    assert.equal(factura.has_xml, 1);
    assert.equal(factura.has_cdr, 1);

    // 6. Descargar XML firmado UBL 2.1 y CDR
    const xmlRes = await call(f, "/api/invoices/xml?order_id=ORDER-FACTURA-0001&kind=xml", cashier);
    assert.equal(xmlRes.status, 200);
    const xmlText = await xmlRes.text();
    assert.match(xmlText, /<cbc:UBLVersionID>2\.1<\/cbc:UBLVersionID>/);
    assert.match(xmlText, /<ds:Signature Id="SignatureSP">/);
    assert.match(xmlText, /<cbc:ID>F001-1<\/cbc:ID>/);

    const cdrRes = await call(f, "/api/invoices/xml?order_id=ORDER-FACTURA-0001&kind=cdr", cashier);
    assert.equal(cdrRes.status, 200);
    assert.match(await cdrRes.text(), /ha sido aceptada/);
  } finally {
    f.db.close();
  }
});

test("Control de caja: Cierre ciego, arqueo con cálculo de diferencia y Reporte Z detallado", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const cashier = await loginSession(f, "cashier");

    // Preparar stock para venta de prueba
    f.db.sqlite.exec(
      "INSERT INTO items(sku,price_cents,on_hand) VALUES('Z-TEST-01',5000,10); INSERT INTO products(sku,catalog_id,name,category) VALUES('Z-TEST-01','Z-01','Prenda Z','Gala'); INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES('Z-TEST-01','location-main',10,0);",
    );

    // 1. Abrir caja con fondo de S/ 100.00
    const openRes = await call(f, "/api/cash", owner, {
      action: "open",
      amount_cents: 10000,
      location_id: "location-main",
    });
    assert.equal(openRes.status, 200);

    // 2. Registrar venta en efectivo por S/ 50.00
    const saleRes = await call(f, "/api/sales", cashier, {
      request_id: "ORDER-CASH-Z-001",
      items: [{ sku: "Z-TEST-01", quantity: 1 }],
      method: "cash",
      doc_type: "03",
      customer: "Cliente general",
      received_cents: 5000,
    });
    assert.equal(saleRes.status, 200);

    // 3. Registrar movimiento manual (retiro de S/ 20.00)
    const moveRes = await call(f, "/api/cash", owner, {
      action: "movement",
      direction: "out",
      amount_cents: 2000,
      note: "Pago de útiles de limpieza",
      location_id: "location-main",
    });
    assert.equal(moveRes.status, 200);

    // Efectivo esperado = 100 + 50 - 20 = 130 (13000 centavos)
    // 4. Cerrar caja con arqueo físico de S/ 120.00 (Faltante de S/ 10.00)
    const closeRes = await call(f, "/api/cash", owner, {
      action: "close",
      amount_cents: 12000,
      note: "Turno mañana",
      location_id: "location-main",
    });
    assert.equal(closeRes.status, 200);
    const closeData = await closeRes.json();
    assert.equal(closeData.expected_cents, 13000);
    assert.equal(closeData.counted_cents, 12000);
    assert.equal(closeData.difference_cents, -1000);

    const sessionId = closeData.session.id;

    // 5. Consultar Reporte Z de la sesión
    const reportRes = await call(f, `/api/cash/report?session_id=${sessionId}`, owner);
    assert.equal(reportRes.status, 200);
    const report = await reportRes.json();
    assert.equal(report.session.id, sessionId);
    assert.equal(report.cash_sales_cents, 5000);
    assert.equal(report.net_movements_cents, -2000);
    assert.equal(report.expected_cents, 13000);
    assert.equal(report.counted_cents, 12000);
    assert.equal(report.difference_cents, -1000);
    assert.equal(report.movements.length, 1);
    assert.equal(report.movements[0].note, "Pago de útiles de limpieza");
  } finally {
    f.db.close();
  }
});

test("Unified product CRUD: createProduct and updateProductDetails support note, cost, supplier and location", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    // 1. Create with note, supplier, cost, location
    const res = await call(f, "/api/products", s, {
      sku: "UNIFIED-001",
      name: "Vestido Sirena Azul",
      category: "Gala",
      price_cents: 89900,
      cost_cents: 45000,
      note: "Elegante vestido corte sirena en tono azul marino.",
      location_id: "location-main",
      quantity: 3,
    });
    assert.equal(res.status, 200);

    // 2. Verify products query returns note, cost_cents, and on_hand
    const listRes = await call(f, "/api/products", s);
    const listBody = await listRes.json();
    const prod = listBody.find((p) => p.sku === "UNIFIED-001");
    assert.ok(prod);
    assert.equal(prod.note, "Elegante vestido corte sirena en tono azul marino.");
    assert.equal(prod.cost_cents, 45000);
    assert.equal(prod.on_hand, 3);

    // 3. Update details including note, name, price, cost
    const updateRes = await call(f, "/api/products/details", s, {
      sku: "UNIFIED-001",
      version: prod.version,
      name: "Vestido Sirena Azul Noche",
      category: "Gala",
      price_cents: 95000,
      cost_cents: 48000,
      note: "Actualizado: Vestido sirena azul noche con pedrería.",
    });
    assert.equal(updateRes.status, 200);

    // 4. Verify updated values
    const updatedProd = f.db.sqlite.prepare("SELECT p.name, p.note, p.cost_cents, i.price_cents FROM products p JOIN items i USING(sku) WHERE p.sku=?").get("UNIFIED-001");
    assert.equal(updatedProd.name, "Vestido Sirena Azul Noche");
    assert.equal(updatedProd.note, "Actualizado: Vestido sirena azul noche con pedrería.");
    assert.equal(updatedProd.cost_cents, 48000);
    assert.equal(updatedProd.price_cents, 95000);
  } finally {
    f.db.close();
  }
});

test("Multi-barcode: persists universal and branch-specific codes via /api/products/barcodes", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    await call(f, "/api/products", s, {
      sku: "BARCODE-001",
      name: "Vestido Barcode Test 1",
      category: "Gala",
      price_cents: 50000,
    });
    f.db.sqlite.prepare("INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-sur','Sede Sur',1,0,100,100)").run();

    const res = await call(f, "/api/products/barcodes", s, {
      sku: "BARCODE-001",
      barcodes: [
        { barcode: "7750001", label: "EAN Universal", location_id: null },
        { barcode: "SUR-001", label: "Etiqueta Sur", location_id: "loc-sur" },
      ],
    });
    assert.equal(res.status, 200);

    const listRes = await call(f, "/api/products", s);
    const products = await listRes.json();
    const prod = products.find((p) => p.sku === "BARCODE-001");
    assert.ok(prod);
    assert.equal(Array.isArray(prod.barcodes), true);
    assert.equal(prod.barcodes.length, 2);
    assert.equal(prod.barcodes[0].barcode, "7750001");
    assert.equal(prod.barcodes[0].location_id, null);
    assert.equal(prod.barcodes[1].barcode, "SUR-001");
    assert.equal(prod.barcodes[1].location_id, "loc-sur");
  } finally {
    f.db.close();
  }
});

test("Multi-barcode: enforces universal uniqueness across different products", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    await call(f, "/api/products", s, { sku: "BC-PROD-A", name: "Prod A", category: "Gala", price_cents: 1000 });
    await call(f, "/api/products", s, { sku: "BC-PROD-B", name: "Prod B", category: "Gala", price_cents: 1000 });

    const resA = await call(f, "/api/products/barcodes", s, {
      sku: "BC-PROD-A",
      barcodes: [{ barcode: "UNI-999", location_id: null }],
    });
    assert.equal(resA.status, 200);

    const resB = await call(f, "/api/products/barcodes", s, {
      sku: "BC-PROD-B",
      barcodes: [{ barcode: "UNI-999", location_id: null }],
    });
    assert.equal(resB.status, 409);
  } finally {
    f.db.close();
  }
});

test("Multi-barcode: allows same branch-specific code in different branches but rejects in same branch", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite.prepare("INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-1','Sede 1',1,0,100,100)").run();
    f.db.sqlite.prepare("INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-2','Sede 2',1,0,100,100)").run();

    await call(f, "/api/products", s, { sku: "BRANCH-P1", name: "P1", category: "Gala", price_cents: 1000 });
    await call(f, "/api/products", s, { sku: "BRANCH-P2", name: "P2", category: "Gala", price_cents: 1000 });

    const res1 = await call(f, "/api/products/barcodes", s, {
      sku: "BRANCH-P1",
      barcodes: [{ barcode: "TAG-100", location_id: "loc-1" }],
    });
    assert.equal(res1.status, 200);

    const res2 = await call(f, "/api/products/barcodes", s, {
      sku: "BRANCH-P2",
      barcodes: [{ barcode: "TAG-100", location_id: "loc-2" }],
    });
    assert.equal(res2.status, 200);

    const res3 = await call(f, "/api/products/barcodes", s, {
      sku: "BRANCH-P2",
      barcodes: [{ barcode: "TAG-100", location_id: "loc-1" }],
    });
    assert.equal(res3.status, 409);
  } finally {
    f.db.close();
  }
});

test("Multi-barcode: createProduct and updateProductDetails persist barcodes atomically", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    const res = await call(f, "/api/products", s, {
      sku: "CRUD-BC-001",
      name: "Vestido Con Barcodes",
      category: "Gala",
      price_cents: 60000,
      barcodes: [
        { barcode: "INIT-001", label: "Inicial", location_id: null },
      ],
    });
    assert.equal(res.status, 200);

    let listRes = await call(f, "/api/products", s);
    let products = await listRes.json();
    let prod = products.find((p) => p.sku === "CRUD-BC-001");
    assert.equal(prod.barcodes.length, 1);
    assert.equal(prod.barcodes[0].barcode, "INIT-001");

    const updateRes = await call(f, "/api/products/details", s, {
      sku: "CRUD-BC-001",
      version: prod.version,
      name: "Vestido Con Barcodes Actualizado",
      barcodes: [
        { barcode: "UPDATED-001", label: "Actualizado", location_id: null },
      ],
    });
    assert.equal(updateRes.status, 200);

    listRes = await call(f, "/api/products", s);
    products = await listRes.json();
    prod = products.find((p) => p.sku === "CRUD-BC-001");
    assert.equal(prod.barcodes.length, 1);
    assert.equal(prod.barcodes[0].barcode, "UPDATED-001");
  } finally {
    f.db.close();
  }
});

test("Multi-barcode: cashier role cannot manage barcodes (403)", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "cashier");
    const res = await call(f, "/api/products/barcodes", s, {
      sku: "DUMMY",
      barcodes: [],
    });
    assert.equal(res.status, 403);
  } finally {
    f.db.close();
  }
});

test("Stock transfers: migration 0012-stock-transfers creates table and registers schema migration", async () => {
  const f = fixture();
  try {
    const row = f.db.sqlite
      .prepare("SELECT version FROM schema_migrations WHERE version='0012-stock-transfers'")
      .get();
    assert.ok(row, "Migration 0012 should be registered");
    const tableInfo = f.db.sqlite
      .prepare("PRAGMA table_info(stock_transfers)")
      .all();
    assert.ok(tableInfo.length > 0, "stock_transfers table should exist");
    const colNames = tableInfo.map((c) => c.name);
    assert.ok(colNames.includes("transfer_code"));
    assert.ok(colNames.includes("from_location_id"));
    assert.ok(colNames.includes("to_location_id"));
    assert.ok(colNames.includes("quantity"));
  } finally {
    f.db.close();
  }
});

test("Stock transfers: owner, inventory and support can transfer stock successfully with full invariants", async () => {
  const f = fixture();
  try {
    // Seed test product and locations
    f.db.sqlite.exec(`
      INSERT INTO locations(id, name, address, active, is_default, created_at, updated_at)
      VALUES('loc-sucursal-1', 'Sucursal Norte', 'Av. Norte 123', 1, 0, 1000, 1000),
            ('loc-sucursal-2', 'Sucursal Sur', 'Av. Sur 456', 1, 0, 1000, 1000);
      INSERT INTO items(sku, price_cents, on_hand, reserved)
      VALUES('SKU-TRANSFER-01', 12000, 20, 2);
      INSERT INTO products(sku, catalog_id, name, category, version)
      VALUES('SKU-TRANSFER-01', 'CAT-TR-01', 'Vestido Transferencia', 'Vestidos', 1);
      INSERT INTO stock_levels(sku, location_id, on_hand, updated_at)
      VALUES('SKU-TRANSFER-01', 'location-main', 15, 1000),
            ('SKU-TRANSFER-01', 'loc-sucursal-1', 5, 1000);
    `);

    // 1. Owner transfers 4 units from location-main (15 on_hand, 2 reserved -> 13 avail) to loc-sucursal-1
    const sOwner = await loginSession(f, "owner");
    const res1 = await call(f, "/api/inventory/transfer", sOwner, {
      sku: "SKU-TRANSFER-01",
      from_location_id: "location-main",
      to_location_id: "loc-sucursal-1",
      quantity: 4,
      note: "Envío a Sucursal Norte",
    });
    assert.equal(res1.status, 200);
    const body1 = await res1.json();
    assert.equal(body1.ok, true);
    assert.match(body1.transfer.transfer_code, /^TR-\d{8}-[A-Z0-9]{6}$/);
    assert.equal(body1.origin_stock.on_hand, 11);
    assert.equal(body1.origin_stock.reserved, 2);
    assert.equal(body1.destination_stock.on_hand, 9);

    // Verify DB state
    const item1 = f.db.sqlite.prepare("SELECT on_hand, reserved FROM items WHERE sku='SKU-TRANSFER-01'").get();
    assert.equal(item1.on_hand, 20, "Total company on_hand must remain invariant (20)");

    // 2. Inventory role transfers 3 units from loc-sucursal-1 (9 on_hand, 0 reserved) to loc-sucursal-2 (previously uncounted/missing)
    const sInv = await loginSession(f, "inventory");
    const res2 = await call(f, "/api/inventory/transfer", sInv, {
      sku: "SKU-TRANSFER-01",
      from_location_id: "loc-sucursal-1",
      to_location_id: "loc-sucursal-2",
      quantity: 3,
      note: "Apertura en Sucursal Sur",
    });
    assert.equal(res2.status, 200);
    const body2 = await res2.json();
    assert.equal(body2.destination_stock.on_hand, 3);
    assert.equal(body2.origin_stock.on_hand, 6);

    const surLevel = f.db.sqlite.prepare("SELECT on_hand FROM stock_levels WHERE sku='SKU-TRANSFER-01' AND location_id='loc-sucursal-2'").get();
    assert.equal(surLevel.on_hand, 3);

    // Verify audit log and stock_transfers count
    const transfers = f.db.sqlite.prepare("SELECT * FROM stock_transfers WHERE sku='SKU-TRANSFER-01'").all();
    assert.equal(transfers.length, 2);
    const audits = f.db.sqlite.prepare("SELECT * FROM inventory_audit WHERE sku='SKU-TRANSFER-01'").all();
    assert.equal(audits.length, 2);

    // 3. Support role transfers 1 unit from loc-sucursal-2 to location-main
    const sSup = await loginSession(f, "cashier");
    f.db.sqlite.prepare("INSERT INTO user_role_overrides VALUES(?,'support')").run(sSup.id);
    const res3 = await call(f, "/api/inventory/transfer", sSup, {
      sku: "SKU-TRANSFER-01",
      from_location_id: "loc-sucursal-2",
      to_location_id: "location-main",
      quantity: 1,
    });
    assert.equal(res3.status, 200);
  } finally {
    f.db.close();
  }
});

test("Stock transfers: rejects cashier with 403 Forbidden", async () => {
  const f = fixture();
  try {
    const sCashier = await loginSession(f, "cashier");
    const res = await call(f, "/api/inventory/transfer", sCashier, {
      sku: "ANY-SKU",
      from_location_id: "location-main",
      to_location_id: "loc-other",
      quantity: 1,
    });
    assert.equal(res.status, 403);
  } finally {
    f.db.close();
  }
});

test("Stock transfers: validates parameters (400) for missing fields, same location, and invalid quantity", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "owner");
    // Missing SKU
    assert.equal((await call(f, "/api/inventory/transfer", s, { from_location_id: "loc1", to_location_id: "loc2", quantity: 1 })).status, 400);
    // Missing to_location_id
    assert.equal((await call(f, "/api/inventory/transfer", s, { sku: "SKU1", from_location_id: "loc1", quantity: 1 })).status, 400);
    // Same origin and destination
    assert.equal((await call(f, "/api/inventory/transfer", s, { sku: "SKU1", from_location_id: "loc1", to_location_id: "loc1", quantity: 1 })).status, 400);
    // Zero quantity
    assert.equal((await call(f, "/api/inventory/transfer", s, { sku: "SKU1", from_location_id: "loc1", to_location_id: "loc2", quantity: 0 })).status, 400);
    // Negative quantity
    assert.equal((await call(f, "/api/inventory/transfer", s, { sku: "SKU1", from_location_id: "loc1", to_location_id: "loc2", quantity: -5 })).status, 400);
    // Non-integer quantity
    assert.equal((await call(f, "/api/inventory/transfer", s, { sku: "SKU1", from_location_id: "loc1", to_location_id: "loc2", quantity: 2.5 })).status, 400);
  } finally {
    f.db.close();
  }
});

test("Stock transfers: returns 404 for nonexistent product or location", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "owner");
    f.db.sqlite.exec(`
      INSERT INTO locations(id, name, address, active, is_default, created_at, updated_at)
      VALUES('loc-alpha', 'Sede Alpha', 'Av. Alpha', 1, 0, 1000, 1000),
            ('loc-beta', 'Sede Beta', 'Av. Beta', 1, 0, 1000, 1000);
      INSERT INTO items(sku, price_cents, on_hand, reserved) VALUES('SKU-REAL', 10000, 10, 0);
      INSERT INTO products(sku, catalog_id, name, category, version)
      VALUES('SKU-REAL', 'CAT-REAL', 'Real', 'Gala', 1);
    `);

    // Nonexistent SKU
    const res1 = await call(f, "/api/inventory/transfer", s, {
      sku: "SKU-NONEXISTENT",
      from_location_id: "loc-alpha",
      to_location_id: "loc-beta",
      quantity: 1,
    });
    assert.equal(res1.status, 404);

    // Nonexistent origin location
    const res2 = await call(f, "/api/inventory/transfer", s, {
      sku: "SKU-REAL",
      from_location_id: "loc-ghost",
      to_location_id: "loc-beta",
      quantity: 1,
    });
    assert.equal(res2.status, 404);

    // Nonexistent dest location
    const res3 = await call(f, "/api/inventory/transfer", s, {
      sku: "SKU-REAL",
      from_location_id: "loc-alpha",
      to_location_id: "loc-ghost",
      quantity: 1,
    });
    assert.equal(res3.status, 404);
  } finally {
    f.db.close();
  }
});

test("Stock transfers: returns 409 for overdraft or reserved stock on default branch", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "owner");
    f.db.sqlite.exec(`
      INSERT INTO locations(id, name, address, active, is_default, created_at, updated_at)
      VALUES('loc-dest-1', 'Sede Destino', 'Av. D', 1, 0, 1000, 1000),
            ('loc-inactive', 'Sede Inactiva', 'Av. I', 0, 0, 1000, 1000);
      INSERT INTO items(sku, price_cents, on_hand, reserved)
      VALUES('SKU-GUARD-01', 10000, 10, 6);
      INSERT INTO products(sku, catalog_id, name, category, version)
      VALUES('SKU-GUARD-01', 'CAT-GUARD', 'Guard Test', 'Gala', 1);
      INSERT INTO stock_levels(sku, location_id, on_hand, updated_at)
      VALUES('SKU-GUARD-01', 'location-main', 10, 1000);
    `);

    // Inactive location -> 409
    const rInactive = await call(f, "/api/inventory/transfer", s, {
      sku: "SKU-GUARD-01",
      from_location_id: "location-main",
      to_location_id: "loc-inactive",
      quantity: 1,
    });
    assert.equal(rInactive.status, 409);

    // Available is 10 on_hand - 6 reserved = 4. Requesting 5 exceeds available -> 409
    const rOverReserved = await call(f, "/api/inventory/transfer", s, {
      sku: "SKU-GUARD-01",
      from_location_id: "location-main",
      to_location_id: "loc-dest-1",
      quantity: 5,
    });
    assert.equal(rOverReserved.status, 409);

    // Requesting 11 exceeds physical on_hand 10 -> 409
    const rOverPhysical = await call(f, "/api/inventory/transfer", s, {
      sku: "SKU-GUARD-01",
      from_location_id: "location-main",
      to_location_id: "loc-dest-1",
      quantity: 11,
    });
    assert.equal(rOverPhysical.status, 409);
  } finally {
    f.db.close();
  }
});

test("Stock distribution: returns accurate distribution and rejects unauthorized access", async () => {
  const f = fixture();
  try {
    f.db.sqlite.exec(`
      INSERT INTO locations(id, name, address, active, is_default, created_at, updated_at)
      VALUES('loc-dist-1', 'Sede Norte', 'Av. N', 1, 0, 1000, 1000),
            ('loc-dist-2', 'Sede Centro', 'Av. C', 1, 0, 1000, 1000);
      INSERT INTO items(sku, price_cents, on_hand, reserved)
      VALUES('SKU-DIST-01', 15000, 12, 3);
      INSERT INTO products(sku, catalog_id, name, category, version)
      VALUES('SKU-DIST-01', 'CAT-DIST', 'Vestido Seda', 'Gala', 1);
      INSERT INTO stock_levels(sku, location_id, on_hand, updated_at)
      VALUES('SKU-DIST-01', 'location-main', 8, 1000),
            ('SKU-DIST-01', 'loc-dist-1', 4, 1000);
    `);

    // Cashier role must be rejected with 403
    const sCashier = await loginSession(f, "cashier");
    const rCash = await call(f, "/api/inventory/distribution?sku=SKU-DIST-01", sCashier);
    assert.equal(rCash.status, 403);

    // Owner role query succeeds
    const sOwner = await loginSession(f, "owner");
    const rOwner = await call(f, "/api/inventory/distribution?sku=SKU-DIST-01", sOwner);
    assert.equal(rOwner.status, 200);
    const body = await rOwner.json();
    assert.equal(body.ok, true);
    assert.equal(body.sku, "SKU-DIST-01");
    assert.equal(body.total_on_hand, 12);
    assert.ok(Array.isArray(body.distribution));

    // Check location-main: on_hand=8, reserved=3, available=5
    const mainDist = body.distribution.find((d) => d.location_id === "location-main");
    assert.ok(mainDist);
    assert.equal(mainDist.on_hand, 8);
    assert.equal(mainDist.reserved, 3);
    assert.equal(mainDist.available, 5);
    assert.equal(mainDist.is_default, 1);

    // Check loc-dist-1: on_hand=4, reserved=0, available=4
    const nDist = body.distribution.find((d) => d.location_id === "loc-dist-1");
    assert.ok(nDist);
    assert.equal(nDist.on_hand, 4);
    assert.equal(nDist.reserved, 0);
    assert.equal(nDist.available, 4);

    // Check loc-dist-2 (uncounted): on_hand=null, reserved=0, available=null
    const cDist = body.distribution.find((d) => d.location_id === "loc-dist-2");
    assert.ok(cDist);
    assert.equal(cDist.on_hand, null);
    assert.equal(cDist.available, null);

    // Missing SKU -> 400
    assert.equal((await call(f, "/api/inventory/distribution", sOwner)).status, 400);

    // Nonexistent SKU -> 404
    assert.equal((await call(f, "/api/inventory/distribution?sku=NO-SUCH-SKU", sOwner)).status, 404);
  } finally {
    f.db.close();
  }
});

test("Soporte oficial irrevocable (fabrizziopelaez91@gmail.com) y cierre de 4 IDOR multi-empresa", async () => {
  const f = fixture();
  try {
    const platformOwner = await loginSession(f, "owner");

    // Crear Empresa B (tercero) vía API
    const createCoRes = await call(f, "/api/companies", platformOwner, {
      name: "Boutique Tercero B",
      industry: "boutique",
      tagline: "Moda B",
    });
    assert.equal(createCoRes.status, 200);
    const compB = f.db.sqlite.prepare("SELECT id FROM companies WHERE name='Boutique Tercero B'").get();
    assert.ok(compB?.id);
    const locB = f.db.sqlite.prepare("SELECT id FROM locations WHERE company_id=?").get(compB.id);
    assert.ok(locB?.id);

    // Crear usuario propietario exclusivo de Empresa B
    f.db.sqlite.prepare(
      "INSERT INTO users(id,email,name,role,active,version,created_at,updated_at) VALUES('owner-b','duenob@gmail.com','Dueno B','owner',1,1,?,?)",
    ).run(epoch(), epoch());
    f.db.sqlite.prepare(
      "INSERT INTO company_memberships(user_id,company_id,role,active,created_at,updated_at) VALUES('owner-b',?,'owner',1,?,?)",
    ).run(compB.id, epoch(), epoch());
    const tokB = random(), csrfB = random();
    const hashTokB = await hash(tokB);
    f.db.sqlite.prepare("INSERT INTO auth_sessions VALUES(?,?,?,?,?)").run(hashTokB, "owner-b", csrfB, epoch(), epoch() + 3600);
    f.db.sqlite.prepare("INSERT INTO session_companies(session_id_hash,company_id,updated_at) VALUES(?,?,?)").run(hashTokB, compB.id, epoch());
    const sOwnerB = { id: "owner-b", email: "duenob@gmail.com", csrf: csrfB, token: tokB, cookie: SESSION_COOKIE + "=" + tokB };

    // Simular intento en BD de degradar/desactivar al soporte oficial en Empresa B
    f.db.sqlite.prepare(
      "INSERT OR REPLACE INTO company_memberships(user_id,company_id,role,active,created_at,updated_at) VALUES('owner-initial',?,'cashier',0,?,?)",
    ).run(compB.id, epoch(), epoch());

    // fabrizziopelaez91@gmail.com mantiene owner en company-xiliana y obtiene support irrevocable en Empresa B
    await call(f, "/api/companies/switch", platformOwner, { company_id: "company-xiliana" });
    assert.equal((await (await call(f, "/api/session", platformOwner)).json()).user.role, "owner");
    const swB = await call(f, "/api/companies/switch", platformOwner, { company_id: compB.id });
    assert.equal(swB.status, 200);
    assert.equal((await swB.json()).role, "support");
    assert.equal((await (await call(f, "/api/session", platformOwner)).json()).user.role, "support");

    // En GET /api/users de Empresa B aparece fabrizziopelaez91@gmail.com como irrevocable:true
    const usersBRes = await call(f, "/api/users", sOwnerB);
    assert.equal(usersBRes.status, 200);
    const usersB = await usersBRes.json();
    const saRow = usersB.find((u) => u.email === "fabrizziopelaez91@gmail.com");
    assert.ok(saRow);
    assert.equal(saRow.role, "support");
    assert.equal(saRow.active, 1);
    assert.equal(saRow.irrevocable, true);

    // Owner B NO puede desactivar ni modificar a fabrizziopelaez91@gmail.com (403)
    const demoteAttempt = await call(f, "/api/users", sOwnerB, {
      id: "owner-initial",
      email: "fabrizziopelaez91@gmail.com",
      name: "Hacker",
      role: "cashier",
      active: false,
      version: 1,
    });
    assert.equal(demoteAttempt.status, 403);

    // Volver platformOwner a company-xiliana para generar recursos de Empresa A
    await call(f, "/api/companies/switch", platformOwner, { company_id: "company-xiliana" });
    f.db.sqlite.exec(`
      INSERT INTO items(sku, price_cents, on_hand) VALUES('SKU-ISO-A', 12000, 10);
      INSERT INTO products(sku, catalog_id, name, category, company_id, version) VALUES('SKU-ISO-A', 'CUSTOM-ISO-A', 'Secreto Comercial Empresa A', 'Gala', 'company-xiliana', 1);
      INSERT INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES('SKU-ISO-A', 'location-main', 10, 1000);
      INSERT INTO product_images(sku, position, source_path, url) VALUES('SKU-ISO-A', 0, 'uploads/iso-a.webp', '/uploads/iso-a.webp');
    `);
    await call(f, "/api/cash", platformOwner, { action: "open", amount_cents: 10000, location_id: "location-main" });
    const saleARes = await call(f, "/api/sales", platformOwner, {
      request_id: "SALE-ISO-A-001",
      location_id: "location-main",
      items: [{ sku: "SKU-ISO-A", quantity: 1 }],
      method: "cash",
      received_cents: 12000,
      doc_type: "03",
      customer: "Cliente A",
    });
    assert.equal(saleARes.status, 200);
    const saleA = await saleARes.json();
    const cashARow = f.db.sqlite.prepare("SELECT id FROM cash_sessions WHERE location_id='location-main' ORDER BY opened_at DESC LIMIT 1").get();
    const cnRes = await call(f, "/api/sales/credit-note", platformOwner, {
      order_id: saleA.id,
      reason_code: "01",
      reason_text: "Anulación prueba",
    });
    assert.equal(cnRes.status, 200);
    const cnA = await cnRes.json();
    const cnRow = f.db.sqlite.prepare("SELECT id FROM credit_notes WHERE order_id=?").get(saleA.id);

    // Owner B intenta IDOR contra recursos de Empresa A -> todos bloqueados o enmascarados
    assert.equal((await call(f, `/api/cash/report?session_id=${encodeURIComponent(cashARow.id)}`, sOwnerB)).status, 404);
    assert.equal((await call(f, `/api/invoices/xml?order_id=${encodeURIComponent(saleA.id)}&kind=xml`, sOwnerB)).status, 404);
    assert.equal((await call(f, `/api/credit-notes/xml?id=${encodeURIComponent(cnRow.id)}&kind=xml`, sOwnerB)).status, 404);
    const imgsB = await (await call(f, "/api/products/images?sku=SKU-ISO-A", sOwnerB)).json();
    assert.deepEqual(imgsB, []);

    const dupRes = await call(f, "/api/products/check-duplicate?sku=SKU-ISO-A&codeOnly=1", sOwnerB);
    assert.equal(dupRes.status, 200);
    const dupText = await dupRes.text();
    assert.equal(dupText.includes("Secreto Comercial Empresa A"), false);
    const dupBody = JSON.parse(dupText);
    assert.equal(dupBody.code_conflicts[0]?.external_tenant, true);
    assert.equal(dupBody.code_conflicts[0]?.sku, null);
  } finally {
    f.db.close();
  }
});

test("Yape Anti-Fraude atómico en sale(), Heartbeat APK, Arqueo Z yape_audit y Cierre Ciego para cajero", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const cashier = await loginSession(f, "cashier");

    f.db.sqlite.exec(`
      INSERT INTO items(sku, price_cents, on_hand) VALUES('SKU-YAPE-01', 10000, 10);
      INSERT INTO products(sku, catalog_id, name, category, company_id, version) VALUES('SKU-YAPE-01', 'CUSTOM-Y1', 'Vestido Yape Audit', 'Gala', 'company-xiliana', 1);
      INSERT INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES('SKU-YAPE-01', 'location-main', 10, 1000);
    `);

    // Configurar Yape detector sin restricción horaria
    const cfgRes = await call(f, "/api/payment-alerts/config", owner, {
      enabled: true,
      paused: false,
      require_work_hours: false,
      allowed_apps: ["yape"],
    });
    assert.equal(cfgRes.status, 200);
    const cfgData = await cfgRes.json();
    const webhookToken = cfgData.config.webhook_token;

    // Heartbeat de APK v1.2.0
    const hbRes = await call(f, "/api/webhooks/payment-push/heartbeat", null, { device: "Xiaomi Redmi Note 13 · v1.2.0" }, { "X-FLEXQR-TOKEN": webhookToken });
    assert.equal(hbRes.status, 200);
    assert.equal((await hbRes.json()).ok, true);
    const cfgCheck = await (await call(f, "/api/payment-alerts/config", owner)).json();
    assert.ok(cfgCheck.last_heartbeat_at > 0);
    assert.match(cfgCheck.last_device_info, /Redmi Note 13/);

    // Abrir caja
    await call(f, "/api/cash", owner, { action: "open", amount_cents: 5000, location_id: "location-main" });
    const cashSess = f.db.sqlite.prepare("SELECT id FROM cash_sessions WHERE closed_at IS NULL LIMIT 1").get();

    // Generar alerta de prueba -> rechazada para venta real (400), aceptada para descarte sin order_id
    const testAlert = await (await call(f, "/api/payment-alerts/test", owner, { app_id: "yape", amount_cents: 10000, sender_name: "Test User" })).json();
    const badTestSale = await call(f, "/api/sales", cashier, {
      request_id: "SALE-TEST-VP-01",
      location_id: "location-main",
      items: [{ sku: "SKU-YAPE-01", quantity: 1 }],
      method: "transfer",
      payment_reference: "Intento con prueba",
      verified_payment_id: testAlert.payment.id,
      doc_type: "NV",
    });
    assert.equal(badTestSale.status, 400);
    assert.equal((await call(f, "/api/payment-alerts/claim", owner, { id: testAlert.payment.id, order_id: "FAKE" })).status, 400);
    assert.equal((await call(f, "/api/payment-alerts/claim", owner, { id: testAlert.payment.id })).status, 200);

    // Webhook real Yape de S/ 80.00
    const whRes = await call(f, "/api/webhooks/payment-push", null, {
      package_name: "com.bcp.innovacxion.yapeapp",
      title: "Yape!",
      text: "Ana Gomez te envio un pago por S/ 80.00. El codigo de seguridad es: 789",
    }, { "X-FLEXQR-TOKEN": webhookToken });
    assert.equal(whRes.status, 200);
    const vp = (await whRes.json()).payment;

    // Monto distinto (venta 100 vs Yape 80) -> 400
    const badAmount = await call(f, "/api/sales", cashier, {
      request_id: "SALE-BAD-AMT-01",
      location_id: "location-main",
      items: [{ sku: "SKU-YAPE-01", quantity: 1 }],
      method: "transfer",
      payment_reference: "Yape 789",
      verified_payment_id: vp.id,
      doc_type: "NV",
    });
    assert.equal(badAmount.status, 400);

    // Vigencia >12h -> 409
    f.db.sqlite.prepare("UPDATE verified_push_payments SET received_at=? WHERE id=?").run(epoch() - 50000, vp.id);
    const expiredRes = await call(f, "/api/sales", cashier, {
      request_id: "SALE-EXP-VP-01",
      location_id: "location-main",
      items: [{ sku: "SKU-YAPE-01", quantity: 1 }],
      method: "mixed",
      split_payments: [
        { method: "transfer", amount_cents: 8000, reference: "Yape 789" },
        { method: "cash", amount_cents: 2000, reference: "" },
      ],
      verified_payment_id: vp.id,
      doc_type: "NV",
    });
    assert.equal(expiredRes.status, 409);

    // Restaurar vigencia actual y ejecutar venta MIXED válida (S/ 80 Yape + S/ 20 Efectivo)
    f.db.sqlite.prepare("UPDATE verified_push_payments SET received_at=? WHERE id=?").run(epoch(), vp.id);
    const validMixed = await call(f, "/api/sales", cashier, {
      request_id: "SALE-OK-VP-01",
      location_id: "location-main",
      items: [{ sku: "SKU-YAPE-01", quantity: 1 }],
      method: "mixed",
      split_payments: [
        { method: "transfer", amount_cents: 8000, reference: "Yape 789" },
        { method: "cash", amount_cents: 2000, reference: "" },
      ],
      verified_payment_id: vp.id,
      doc_type: "NV",
    });
    assert.equal(validMixed.status, 200);
    const saleOk = await validMixed.json();
    const vpAfter = f.db.sqlite.prepare("SELECT status, claimed_order_id FROM verified_push_payments WHERE id=?").get(vp.id);
    assert.equal(vpAfter.status, "claimed");
    assert.equal(vpAfter.claimed_order_id, saleOk.id);

    // Intentar reusar la misma alerta Yape -> 409
    const reuseRes = await call(f, "/api/sales", cashier, {
      request_id: "SALE-REUSE-VP-01",
      location_id: "location-main",
      items: [{ sku: "SKU-YAPE-01", quantity: 1 }],
      method: "mixed",
      split_payments: [
        { method: "transfer", amount_cents: 8000, reference: "Yape 789" },
        { method: "cash", amount_cents: 2000, reference: "" },
      ],
      verified_payment_id: vp.id,
      doc_type: "NV",
    });
    assert.equal(reuseRes.status, 409);

    // Cajero sigue bloqueado en /api/cash (403), pero puede hacer cierre ciego en /api/pos/blind-close sin ver esperado
    assert.equal((await call(f, "/api/cash", cashier)).status, 403);
    assert.equal((await call(f, "/api/cash", cashier, { action: "close", amount_cents: 7000 })).status, 403);
    const blindRes = await call(f, "/api/pos/blind-close", cashier, { location_id: "location-main", counted_cents: 7000, note: "Turno noche" });
    assert.equal(blindRes.status, 200);
    const blindBody = await blindRes.json();
    assert.equal(blindBody.ok, true);
    assert.equal("expected_cents" in blindBody, false);
    assert.equal("difference_cents" in blindBody, false);

    // Propietario revisa Arqueo Z con yape_audit exacto
    const zRes = await call(f, `/api/cash/report?session_id=${encodeURIComponent(cashSess.id)}`, owner);
    assert.equal(zRes.status, 200);
    const zData = await zRes.json();
    assert.equal(zData.yape_audit.verified_cents, 8000);
    assert.equal(zData.yape_audit.declared_transfer_cents, 8000);
    assert.equal(zData.yape_audit.discrepancy_cents, 0);
    assert.equal(zData.yape_audit.unclaimed_count, 0);
  } finally {
    f.db.close();
  }
});

test("Hardening de /citas: disponibilidad de horarios, bloqueo doble reserva 409, rate-limit 429 y gestión autenticada", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const cashier = await loginSession(f, "cashier");
    const ipHeader = { "CF-Connecting-IP": "198.51.100.77" };

    const r1 = await call(f, "/api/public/appointments", null, {
      contact_name: "Lucía Vega",
      whatsapp: "999111222",
      business_name: "Boutique Vega",
      appointment_date: "2026-12-15",
      appointment_time: "10:00",
      budget_pen: 650,
    }, ipHeader);
    assert.equal(r1.status, 200);
    const a1 = (await r1.json()).appointment;

    // Slots públicos muestran 10:00 ocupado
    const slotsRes = await call(f, "/api/public/appointments/slots?date=2026-12-15");
    assert.equal(slotsRes.status, 200);
    const slots = await slotsRes.json();
    assert.ok(slots.booked.includes("10:00"));

    // Doble reserva en el mismo horario -> 409
    const dupSlot = await call(f, "/api/public/appointments", null, {
      contact_name: "Otro Cliente",
      whatsapp: "999333444",
      appointment_date: "2026-12-15",
      appointment_time: "10:00",
    }, { "CF-Connecting-IP": "198.51.100.88" });
    assert.equal(dupSlot.status, 409);

    // Rate-limit: 4 citas más (total 5) permitidas para la misma IP; 6ta -> 429
    for (const hr of ["11:00", "12:00", "15:00", "16:00"]) {
      const okSlot = await call(f, "/api/public/appointments", null, {
        contact_name: "Cliente " + hr,
        whatsapp: "999111222",
        appointment_date: "2026-12-15",
        appointment_time: hr,
      }, ipHeader);
      assert.equal(okSlot.status, 200);
    }
    const rateLimited = await call(f, "/api/public/appointments", null, {
      contact_name: "Spam Bot",
      whatsapp: "999111222",
      appointment_date: "2026-12-15",
      appointment_time: "17:00",
    }, ipHeader);
    assert.equal(rateLimited.status, 429);

    // RBAC en gestión de citas: cashier 403, owner 200
    assert.equal((await call(f, "/api/appointments", cashier)).status, 403);
    const listAppts = await call(f, "/api/appointments", owner);
    assert.equal(listAppts.status, 200);
    const apptsBody = await listAppts.json();
    assert.ok(apptsBody.appointments.length >= 5);

    const updAppt = await call(f, "/api/appointments/status", owner, { id: a1.id, status: "attended" });
    assert.equal(updAppt.status, 200);
    assert.equal((await updAppt.json()).status, "attended");
  } finally {
    f.db.close();
  }
});

test("Plan Omnicanal S/ 249.90 en Xiliana Boutique: 2 sedes, catálogo web y bloqueo en 3ra sede o GPS", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");

    // 1. Verificar suscripción inicial de company-xiliana: Omnicanal activo S/ 249.90
    const subRes = await call(f, "/api/subscription", owner);
    assert.equal(subRes.status, 200);
    const { subscription: sub, catalog, addons } = await subRes.json();
    assert.equal(catalog.omnicanal.monthly_cents, 24990);
    assert.equal(addons.whatsapp_ai.monthly_cents, 12990);
    assert.equal(sub.company_id, "company-xiliana");
    assert.equal(sub.plan_id, "omnicanal");
    assert.equal(sub.plan_status, "active");
    assert.equal(sub.monthly_price_cents, 24990);
    assert.equal(sub.requires_activation, false);
    assert.equal(sub.features.web_catalog, true);
    assert.equal(sub.features.yape_detector, true);
    assert.equal(sub.features.gps_multisede, false);
    assert.equal(sub.limits.max_locations, 2);

    // 2. Segunda sede permitida (200)
    const loc2Res = await call(f, "/api/locations", owner, {
      name: "Shopping Way",
      code: "SWAY",
      address: "Av. Principal 200",
      active: true,
    });
    assert.equal(loc2Res.status, 200);

    // 3. Tercera sede bloqueada con 403 en Omnicanal
    const loc3Res = await call(f, "/api/locations", owner, {
      name: "Sede Surco",
      code: "SURCO",
      address: "Av. Caminos del Inca 500",
      active: true,
    });
    assert.equal(loc3Res.status, 403);

    // 4. Coordenadas GPS bloqueadas con 403 sin plan Multi-Sede Pro (S/ 269.90)
    const locList = await (await call(f, "/api/locations", owner)).json();
    const loc2 = locList.find((l) => l.name === "Shopping Way");
    assert.ok(loc2);
    const gpsBlocked = await call(f, "/api/locations", owner, {
      id: loc2.id,
      version: loc2.version,
      name: "Shopping Way",
      code: "SWAY",
      address: "Av. Principal 200",
      active: true,
      lat: -12.1219,
      lng: -77.0299,
      gps_radius_meters: 150,
    });
    assert.equal(gpsBlocked.status, 403);
  } finally {
    f.db.close();
  }
});

test("Prueba gratuita 3 días (Emprendedor S/ 69.90): /citas en cada ingreso, candados 403, vencimiento 402 y activación SuperAdmin", async () => {
  const f = fixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const owner = await loginSession(f, "owner");

    // 1. Primer ingreso Google con Gmail nuevo -> crea empresa con prueba de 3 días + redirect mostrar_citas=1
    const cfg1 = await call(f, "/auth/config");
    const d1 = await cfg1.json();
    const chCookie1 = cfg1.headers.get("Set-Cookie").split(";")[0];
    const token1 = await jwt(
      claims(d1.nonce, {
        sub: "google-trial-client-1",
        email: "nuevocliente@gmail.com",
        name: "Nuevo Cliente Boutique",
      }),
      keypair.privateKey,
    );
    const login1Res = await worker.fetch(
      new Request(origin + "/auth/google/callback", {
        method: "POST",
        headers: {
          Origin: origin,
          Cookie: chCookie1,
          "X-CSRF-Token": d1.csrf,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ credential: token1, onboarding: true }),
      }),
      f.env,
      {},
    );
    assert.equal(login1Res.status, 200);
    const login1Data = await login1Res.json();
    assert.equal(login1Data.ok, true);
    assert.equal(login1Data.redirect, "/panel?bienvenida=1&mostrar_citas=1");

    // 2. Segundo ingreso del cliente en prueba -> sigue mostrando /citas (?mostrar_citas=1)
    const cfg2 = await call(f, "/auth/config");
    const d2 = await cfg2.json();
    const chCookie2 = cfg2.headers.get("Set-Cookie").split(";")[0];
    const token2 = await jwt(
      claims(d2.nonce, {
        sub: "google-trial-client-1",
        email: "nuevocliente@gmail.com",
        name: "Nuevo Cliente Boutique",
      }),
      keypair.privateKey,
    );
    const login2Res = await worker.fetch(
      new Request(origin + "/auth/google/callback", {
        method: "POST",
        headers: {
          Origin: origin,
          Cookie: chCookie2,
          "X-CSRF-Token": d2.csrf,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ credential: token2, onboarding: false }),
      }),
      f.env,
      {},
    );
    assert.equal(login2Res.status, 200);
    const login2Data = await login2Res.json();
    assert.equal(login2Data.redirect, "/panel?mostrar_citas=1");

    // Obtener sesión completa (cookie + csrf) del cliente en prueba
    const sessionCookie = login2Res.headers.get("Set-Cookie").split(";")[0];
    const sessRes = await call(f, "/api/session", { cookie: sessionCookie });
    assert.equal(sessRes.status, 200);
    const sessJson = await sessRes.json();
    const trialCid = sessJson.company.id;
    const trialSession = {
      id: sessJson.user.id,
      email: "nuevocliente@gmail.com",
      cookie: sessionCookie,
      csrf: sessJson.token,
    };

    // 3. Validar suscripción Emprendedor S/ 99.90 en modo prueba de 3 días
    const subRes = await call(f, "/api/subscription", trialSession);
    assert.equal(subRes.status, 200);
    const { subscription: sub } = await subRes.json();
    assert.equal(sub.plan_id, "emprendedor");
    assert.equal(sub.plan_status, "trial");
    assert.equal(sub.monthly_price_cents, 9990);
    assert.equal(sub.is_trial, true);
    assert.equal(sub.requires_activation, true);
    assert.equal(sub.trial_remaining_days, 3);

    // 4. Operaciones base de Emprendedor funcionan (crear producto, abrir caja, vender)
    assert.equal(
      (
        await call(f, "/api/products", trialSession, {
          sku: "TRIAL-SKU-01",
          name: "Polo Pima Prueba",
          category: "Polos",
          price_cents: 5900,
          quantity: 6,
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await call(f, "/api/cash", trialSession, {
          action: "open",
          amount_cents: 10000,
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await call(f, "/api/sales", trialSession, {
          request_id: "TRIAL-SALE-01",
          items: [{ sku: "TRIAL-SKU-01", quantity: 1 }],
          method: "cash",
          received_cents: 6000,
          doc_type: "NV",
        })
      ).status,
      200,
    );

    // 5. Candados 403 en módulos no contratados y RBAC de /api/subscription/admin
    assert.equal((await call(f, "/api/payment-alerts/test", trialSession, {})).status, 403);
    assert.equal(
      (
        await call(f, "/api/layaways", trialSession, {
          customer_name: "Ana Prueba",
          customer_phone: "999111222",
          items: [{ sku: "TRIAL-SKU-01", quantity: 1 }],
          deposit_cents: 1500,
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await call(f, "/api/purchases", trialSession, {
          supplier_name: "Proveedor Trial",
          items: [{ sku: "TRIAL-SKU-01", quantity: 2, unit_cost_cents: 2500 }],
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await call(f, "/api/products/publication", trialSession, {
          sku: "TRIAL-SKU-01",
          published: true,
          ackRisk: true,
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await call(f, "/api/locations", trialSession, {
          name: "Sucursal 2 Bloqueada",
          code: "SUC2",
          address: "Calle Falsa 123",
          active: true,
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await call(f, "/api/companies", trialSession, {
          name: "Segunda Empresa Bloqueada",
          ruc: "20512345671",
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await call(f, "/api/subscription/admin", trialSession, {
          company_id: trialCid,
          plan_id: "multisede",
          plan_status: "active",
        })
      ).status,
      403,
    );

    // 6. Vencimiento tras 3 días: GET sigue mostrando productos intactos (200), POST se bloquea (402)
    f.db.sqlite
      .prepare("UPDATE company_subscriptions SET trial_ends_at=? WHERE company_id=?")
      .run(epoch() - 60, trialCid);

    const readAfterExpiry = await call(f, "/api/products", trialSession);
    assert.equal(readAfterExpiry.status, 200);
    const savedList = await readAfterExpiry.json();
    assert.ok(savedList.some((p) => p.sku === "TRIAL-SKU-01"));

    const writeAfterExpiry = await call(f, "/api/products", trialSession, {
      sku: "TRIAL-SKU-02",
      name: "Producto Bloqueado",
      category: "Polos",
      price_cents: 4500,
      quantity: 1,
    });
    assert.equal(writeAfterExpiry.status, 402);

    // 7. SuperAdmin (fabrizziopelaez91@gmail.com) activa Plan Negocio + Add-on WhatsApp IA -> desbloquea
    const adminUpd = await call(f, "/api/subscription/admin", owner, {
      company_id: trialCid,
      plan_id: "negocio",
      plan_status: "active",
      addon_whatsapp_ai: true,
      notes: "Activado tras cita",
    });
    assert.equal(adminUpd.status, 200);
    const adminData = await adminUpd.json();
    assert.equal(adminData.ok, true);
    assert.equal(adminData.subscription.total_monthly_cents, 29980); // 16990 + 12990

    assert.equal(
      (
        await call(f, "/api/products", trialSession, {
          sku: "TRIAL-SKU-02",
          name: "Producto Desbloqueado",
          category: "Polos",
          price_cents: 4500,
          quantity: 1,
        })
      ).status,
      200,
    );
    assert.equal((await call(f, "/api/payment-alerts/test", trialSession, {})).status, 200);
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});

async function onboardGoogleUser(f, email, sub, name) {
  const cfg = await call(f, "/auth/config");
  const d = await cfg.json();
  const chCookie = cfg.headers.get("Set-Cookie").split(";")[0];
  const token = await jwt(claims(d.nonce, { sub, email, name }), keypair.privateKey);
  const res = await worker.fetch(
    new Request(origin + "/auth/google/callback", {
      method: "POST",
      headers: {
        Origin: origin,
        Cookie: chCookie,
        "X-CSRF-Token": d.csrf,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ credential: token, onboarding: true }),
    }),
    f.env,
    {},
  );
  assert.equal(res.status, 200);
  const sessionCookie = res.headers.get("Set-Cookie").split(";")[0];
  const sessRes = await call(f, "/api/session", { cookie: sessionCookie });
  assert.equal(sessRes.status, 200);
  const sessJson = await sessRes.json();
  return {
    id: sessJson.user.id,
    email,
    companyId: sessJson.company.id,
    cookie: sessionCookie,
    csrf: sessJson.token,
  };
}

test("P0-1: propietario de empresa propia puede editar y cambiar a su empresa sin chocar con addon_extra_companies", async () => {
  const f = fixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const client = await onboardGoogleUser(f, "boticasol@gmail.com", "google-p01-sub", "Botica Sol");
    const updRes = await call(f, "/api/companies/update", client, {
      id: client.companyId,
      name: "Botica Sol Renombrada",
      industry: "pharmacy",
      ruc: "20512345671",
    });
    assert.equal(updRes.status, 200);
    const updBody = await updRes.json();
    assert.equal(updBody.company.name, "Botica Sol Renombrada");

    const swRes = await call(f, "/api/companies/switch", client, {
      company_id: client.companyId,
    });
    assert.equal(swRes.status, 200);

    // Crear una segunda empresa adicional sin addon sigue bloqueado (403)
    const createSecond = await call(f, "/api/companies", client, {
      name: "Segunda Empresa Extra",
      ruc: "20512345671",
    });
    assert.equal(createSecond.status, 403);
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});

test("P0-2 y P1-2: series SUNAT (B001/F001), tax_documents y textos están aislados por empresa", async () => {
  const f = fixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const xilianaOwner = await loginSession(f, "owner");
    const c2 = await onboardGoogleUser(f, "boticaluna@gmail.com", "google-p02-c2", "Botica Luna");
    const c3 = await onboardGoogleUser(f, "minimarketmar@gmail.com", "google-p02-c3", "Minimarket Mar");

    // c2 configura B001 desde 450
    const cfg2 = await call(f, "/api/tax-config", c2, {
      ruc: "20512345671",
      legal_name: "BOTICA LUNA S.A.C.",
      trade_name: "Botica Luna",
      doc_mode: "sunat",
      continuity_mode: "continue_existing",
      boleta_serie: "B001",
      boleta_last_number: 450,
      factura_serie: "F001",
      factura_last_number: 0,
    });
    assert.equal(cfg2.status, 200);

    // Xiliana emite Boleta B001: DEBE seguir en B001-00000001 (sin contaminación de c2)
    assert.equal(
      (await call(f, "/api/products", xilianaOwner, {
        sku: "XIL-ISO-01",
        name: "Vestido Seda Xiliana",
        category: "Gala",
        price_cents: 12000,
        quantity: 5,
      })).status,
      200,
    );
    assert.equal((await call(f, "/api/cash", xilianaOwner, { action: "open", amount_cents: 10000 })).status, 200);
    const saleXilRes = await call(f, "/api/sales", xilianaOwner, {
      request_id: "SALE-XIL-ISO-1",
      items: [{ sku: "XIL-ISO-01", quantity: 1 }],
      method: "cash",
      doc_type: "03",
      customer: "Cliente Uno",
      customer_doc_number: "45678901",
      received_cents: 12000,
    });
    assert.equal(saleXilRes.status, 200);
    const saleXil = await saleXilRes.json();
    assert.equal(saleXil.number_formatted, "B001-00000001");

    // c3 también emite su primera Boleta B001-00000001 sin choque UNIQUE en D1
    assert.equal(
      (await call(f, "/api/products", c3, {
        sku: "MAR-ISO-01",
        name: "Agua Mineral 1L",
        category: "Bebidas",
        price_cents: 500,
        quantity: 10,
      })).status,
      200,
    );
    assert.equal((await call(f, "/api/cash", c3, { action: "open", amount_cents: 5000 })).status, 200);
    const saleC3Res = await call(f, "/api/sales", c3, {
      request_id: "SALE-MAR-ISO-1",
      items: [{ sku: "MAR-ISO-01", quantity: 1 }],
      method: "cash",
      doc_type: "03",
      customer: "Cliente Mar",
      customer_doc_number: "45678901",
      received_cents: 500,
    });
    assert.equal(saleC3Res.status, 200);
    const saleC3 = await saleC3Res.json();
    assert.equal(saleC3.number_formatted, "B001-00000001");
    assert.equal(saleC3.voucher_url.includes("/comprobante/"), true);

    // Verificar P1-2: el comprobante QR de c3 y el XML firmado NO mencionan XILIANA BOUTIQUE
    const voucherRes = await call(f, saleC3.voucher_url);
    assert.equal(voucherRes.status, 200);
    const voucherHtml = await voucherRes.text();
    assert.equal(/XILIANA BOUTIQUE/i.test(voucherHtml), false);

    // Verificar P1-1: sin payment_push_config, GET /api/payment-alerts responde vacío sin consultar pagos
    const pushEmptyRes = await call(f, "/api/payment-alerts", c3);
    assert.equal(pushEmptyRes.status, 200);
    const pushEmpty = await pushEmptyRes.json();
    assert.equal(pushEmpty.enabled, false);
    assert.deepEqual(pushEmpty.payments, []);
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});

test("Panel Maestro SaaS: MRR, vencimiento paid_days=30, respaldo D1 sanitizado y RBAC estricto SuperAdmin", async () => {
  const f = fixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const superAdmin = await loginSession(f, "owner");
    const cashier = await loginSession(f, "cashier");
    const normalOwner = await onboardGoogleUser(f, "cliente.saas@gmail.com", "google-saas-sub", "Tienda SaaS");

    // 1. RBAC estricto: cajero y propietario común reciben 403 en /api/admin/*
    assert.equal((await call(f, "/api/admin/saas-overview", cashier)).status, 403);
    assert.equal((await call(f, "/api/admin/saas-overview", normalOwner)).status, 403);
    assert.equal((await call(f, "/api/admin/backup", normalOwner)).status, 403);

    // 2. Activar 30 días pagados en cliente.saas -> fija current_period_ends_at ~30d adelante
    const nowSec = epoch();
    const actRes = await call(f, "/api/subscription/admin", superAdmin, {
      company_id: normalOwner.companyId,
      plan_id: "omnicanal",
      plan_status: "active",
      paid_days: 30,
      notes: "Pago Yape mes 1",
    });
    assert.equal(actRes.status, 200);
    const actData = await actRes.json();
    assert.ok(actData.subscription.current_period_ends_at >= nowSec + 29 * 86400);
    assert.equal(actData.subscription.billing_remaining_days >= 29, true);

    // 3. SuperAdmin ve MRR acumulado (>= S/ 499.80 = Xiliana S/ 249.90 + Cliente SaaS S/ 249.90)
    const ovRes = await call(f, "/api/admin/saas-overview", superAdmin);
    assert.equal(ovRes.status, 200);
    const ov = await ovRes.json();
    assert.ok(ov.mrr_cents >= 49980);
    assert.ok(ov.counts.active >= 2);
    assert.ok(ov.companies.some((c) => c.company_id === normalOwner.companyId && c.notes === "Pago Yape mes 1"));

    // 4. Backup D1 incluye tablas de negocio y excluye secretos/sesiones
    const bkpRes = await call(f, "/api/admin/backup", superAdmin);
    assert.equal(bkpRes.status, 200);
    assert.match(bkpRes.headers.get("Content-Disposition") || "", /flexqr-backup-\d{4}-\d{2}-\d{2}\.json/);
    const bkp = await bkpRes.json();
    assert.ok(Array.isArray(bkp.tables.companies) && bkp.tables.companies.length >= 2);
    assert.equal(bkp.tables.integration_secrets, undefined);
    assert.equal(bkp.tables.auth_sessions, undefined);
    assert.equal("google_sub" in (bkp.tables.users[0] || {}), false);
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});

test("/login.js declara nextParam antes de enviarlo en /auth/google/callback (sin ReferenceError TDZ)", async () => {
  const f = fixture();
  try {
    const res = await call(f, "/login.js");
    assert.equal(res.status, 200);
    const code = await res.text();
    const declIdx = code.indexOf('const nextParam = params.get("next") || ""');
    const useIdx = code.indexOf("onboarding: nextParam !==");
    assert.ok(declIdx >= 0, "nextParam declaration missing in served /login.js");
    assert.ok(useIdx > declIdx, "nextParam used before declaration (TDZ ReferenceError)");
  } finally {
    f.db.close();
  }
});

test("Regresión aislamiento multi-tenant: trial owner no accede a company-xiliana, /api/users, /api/appointments ni /api/cash ajeno", async () => {
  const f = fixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const xilianaOwner = await loginSession(f, "owner");
    const xilianaLoc = f.db.sqlite
      .prepare("SELECT id FROM locations WHERE company_id = 'company-xiliana' LIMIT 1")
      .get();
    assert.ok(xilianaLoc?.id, "Xiliana default location must exist");

    // Abrir caja en Xiliana para asegurar que exista sesión de caja en la sede ajena
    assert.equal(
      (await call(f, "/api/cash", xilianaOwner, { action: "open", amount_cents: 5000, location_id: xilianaLoc.id })).status,
      200,
    );

    const trialOwner = await onboardGoogleUser(f, "trial-iso@gmail.com", "google-trial-iso-sub", "Tienda Trial");
    assert.notEqual(trialOwner.companyId, "company-xiliana");

    // 1. No puede cambiar ni iniciar sesión en company-xiliana
    const switchRes = await call(f, "/api/companies/switch", trialOwner, { company_id: "company-xiliana" });
    assert.equal(switchRes.status, 403);

    const sessRow = f.db.sqlite
      .prepare("SELECT session_id_hash FROM session_companies WHERE company_id = ? LIMIT 1")
      .get(trialOwner.companyId);
    assert.ok(sessRow?.session_id_hash);
    f.db.sqlite
      .prepare("UPDATE session_companies SET company_id = 'company-xiliana' WHERE session_id_hash = ?")
      .run(sessRow.session_id_hash);
    const hijackedSess = await call(f, "/api/session", trialOwner);
    assert.equal(hijackedSess.status, 401);

    // Restaurar sesión válida de trialOwner en su propia empresa
    f.db.sqlite
      .prepare("UPDATE session_companies SET company_id = ? WHERE session_id_hash = ?")
      .run(trialOwner.companyId, sessRow.session_id_hash);

    // 2. No puede sobrescribir un usuario de company-xiliana vía POST /api/users
    const overwriteOwner = await call(f, "/api/users", trialOwner, {
      id: "owner-initial",
      email: "fabrizziopelaez91@gmail.com",
      name: "Hijacked",
      role: "cashier",
      active: false,
    });
    assert.ok(overwriteOwner.status === 403 || overwriteOwner.status === 400, `expected 403/400, got ${overwriteOwner.status}`);
    const xilUserAfter = f.db.sqlite
      .prepare("SELECT name, role, active FROM users WHERE id = 'owner-initial'")
      .get();
    assert.equal(xilUserAfter.role, "owner");
    assert.equal(xilUserAfter.active, 1);

    // 3. Recibe 403 en GET /api/appointments
    const apptRes = await call(f, "/api/appointments", trialOwner);
    assert.equal(apptRes.status, 403);

    // 4. No puede leer la caja de company-xiliana vía GET /api/cash?location_id=...
    const cashRes = await call(f, `/api/cash?location_id=${encodeURIComponent(xilianaLoc.id)}`, trialOwner);
    if (cashRes.status !== 403) {
      assert.equal(cashRes.status, 200);
      const cashJson = await cashRes.json();
      assert.equal(cashJson.current, null);
      assert.deepEqual(cashJson.history, []);
    }
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});

test("Regresión D1 schema cache (_rawDb) y reducción de db_queries en /api/bootstrap", async () => {
  const f = fixture();
  let schemaSetupQueries = 0;
  const rawDb = f.db;
  // Envolver D1 simulando comportamiento real de D1.batch() para SELECTs y contando PRAGMA/sqlite_master
  const instrumentedEnv = {
    ...f.env,
    XILIANA_DB: {
      prepare(sql) {
        if (/\b(PRAGMA|sqlite_master)\b/i.test(sql)) {
          const orig = rawDb.prepare(sql);
          return {
            bind(...p) {
              orig.bind(...p);
              return this;
            },
            async first() {
              schemaSetupQueries++;
              return orig.first();
            },
            async all() {
              schemaSetupQueries++;
              return orig.all();
            },
            async run() {
              schemaSetupQueries++;
              return orig.run();
            },
          };
        }
        const stmt = rawDb.prepare(sql);
        stmt._isSelect = /^\s*(SELECT|WITH)\b/i.test(sql);
        return stmt;
      },
      async batch(statements) {
        if (statements.every((s) => s._isSelect)) {
          return Promise.all(statements.map((s) => s.all()));
        }
        return rawDb.batch(statements);
      },
    },
  };
  try {
    const owner = await loginSession(f, "owner");
    const req1 = await worker.fetch(request("/api/bootstrap", owner), instrumentedEnv, { waitUntil() {} });
    assert.equal(req1.status, 200);
    const setupAfterFirst = schemaSetupQueries;

    // Segunda llamada consecutiva: _rawDb WeakSet evita repetir PRAGMA/sqlite_master
    const req2 = await worker.fetch(request("/api/bootstrap", owner), instrumentedEnv, { waitUntil() {} });
    assert.equal(req2.status, 200);
    assert.equal(schemaSetupQueries, setupAfterFirst, "Consecutive request must reuse _rawDb schema cache");

    // Verificar reducción significativa de db_queries desde baseline 49 en /api/bootstrap
    const timing = req2.headers.get("Server-Timing") || "";
    const match = timing.match(/queries=(\d+)/);
    assert.ok(match, `Expected Server-Timing queries=<n>, got: ${timing}`);
    const dbQueries = Number(match[1]);
    assert.ok(dbQueries < 40, `Expected /api/bootstrap db_queries < 40 (was 49), got ${dbQueries}`);
  } finally {
    f.db.close();
  }
});

test("Regresión Wave 2 (a): audit_companies aísla auth.login y auth.logout de tenant secundario fuera de /api/audit de company-xiliana", async () => {
  const f = fixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const trialOwner = await onboardGoogleUser(f, "audit-iso@gmail.com", "google-audit-iso-sub", "Bodega Audit");
    assert.notEqual(trialOwner.companyId, "company-xiliana");

    const logoutRes = await call(f, "/auth/logout", trialOwner, {});
    assert.equal(logoutRes.status, 200);

    // Segundo login normal de tenant secundario para disparar auth.login
    const cfg = await call(f, "/auth/config");
    const d = await cfg.json();
    const chCookie = cfg.headers.get("Set-Cookie").split(";")[0];
    const token = await jwt(
      claims(d.nonce, { sub: "google-audit-iso-sub", email: "audit-iso@gmail.com", name: "Bodega Audit" }),
      keypair.privateKey,
    );
    const loginRes = await worker.fetch(
      new Request(origin + "/auth/google/callback", {
        method: "POST",
        headers: {
          Origin: origin,
          Cookie: chCookie,
          "X-CSRF-Token": d.csrf,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ credential: token, onboarding: false }),
      }),
      f.env,
      {},
    );
    assert.equal(loginRes.status, 200);

    const xilianaOwner = await loginSession(f, "owner");
    const auditRes = await call(f, "/api/audit", xilianaOwner);
    assert.equal(auditRes.status, 200);
    const auditRows = await auditRes.json();
    assert.ok(Array.isArray(auditRows));
    assert.equal(
      auditRows.some(
        (r) =>
          r.actor_email === "audit-iso@gmail.com" ||
          r.actor_id === trialOwner.id ||
          r.target_id === trialOwner.id,
      ),
      false,
      "Secondary tenant auth.login/auth.logout must not leak into company-xiliana /api/audit",
    );

    const tenantAudit = f.db.sqlite
      .prepare(
        "SELECT a.action, a.actor_email FROM audit_log a JOIN audit_companies ac ON ac.audit_id = a.id WHERE ac.company_id = ? ORDER BY a.rowid",
      )
      .all(trialOwner.companyId);
    assert.ok(tenantAudit.some((r) => r.action === "auth.onboarding_signup" && r.actor_email === "audit-iso@gmail.com"));
    assert.ok(tenantAudit.some((r) => r.action === "auth.logout" && r.actor_email === "audit-iso@gmail.com"));
    assert.ok(tenantAudit.some((r) => r.action === "auth.login" && r.actor_email === "audit-iso@gmail.com"));
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});

test("Regresión Wave 2 (d): /icons/icon-192.png devuelve ETag + 304 Not Modified y /uploads/<key> deniega acceso cross-tenant (404)", async () => {
  const f = fixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = googleFetch;
  try {
    const iconRes = await call(f, "/icons/icon-192.png");
    assert.equal(iconRes.status, 200);
    const etag = iconRes.headers.get("ETag");
    assert.ok(etag, "Expected ETag header on /icons/icon-192.png");

    const icon304 = await call(f, "/icons/icon-192.png", null, undefined, { "If-None-Match": etag });
    assert.equal(icon304.status, 304);

    const tenantA = await onboardGoogleUser(f, "uploads-iso-a@gmail.com", "google-uploads-a-sub", "Tienda Uploads A");
    const tenantB = await onboardGoogleUser(f, "uploads-iso-b@gmail.com", "google-uploads-b-sub", "Tienda Uploads B");
    const xilianaInventory = await loginSession(f, "inventory");

    const uploadKey = "a1b2c3d4-1111-2222-3333-444455556666.png";
    f.files.set(uploadKey, {
      body: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      httpMetadata: { contentType: "image/png" },
    });
    f.db.sqlite.prepare("INSERT INTO items(sku, price_cents, on_hand) VALUES(?,?,?)").run("SKU-UPL-A", 5000, 3);
    f.db.sqlite
      .prepare("INSERT INTO products(sku, catalog_id, name, category, image, company_id, version) VALUES(?,?,?,?,?,?,1)")
      .run("SKU-UPL-A", "CAT-UPL-A", "Foto Tenant A", "General", `/uploads/${uploadKey}`, tenantA.companyId);
    f.db.sqlite
      .prepare("INSERT INTO product_images(sku, position, source_path, url) VALUES(?, 0, ?, ?)")
      .run("SKU-UPL-A", `uploads/${uploadKey}`, `/uploads/${uploadKey}`);

    const ownRes = await call(f, `/uploads/${uploadKey}`, tenantA);
    assert.equal(ownRes.status, 200);
    assert.equal(ownRes.headers.get("Content-Type"), "image/png");

    const crossTenantB = await call(f, `/uploads/${uploadKey}`, tenantB);
    assert.equal(crossTenantB.status, 404);

    const crossXilianaStaff = await call(f, `/uploads/${uploadKey}`, xilianaInventory);
    assert.equal(crossXilianaStaff.status, 404);
  } finally {
    globalThis.fetch = originalFetch;
    f.db.close();
  }
});
