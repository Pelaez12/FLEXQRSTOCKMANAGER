import unittest
import tempfile
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from store import Store

class LocalImageWipeChallengerTest(unittest.TestCase):
    def test_editing_product_without_staging_photos_preserves_existing_photos(self):
        tmp = Path(tempfile.mkdtemp()) / "test.sqlite"
        s = Store(tmp)
        
        # 1. Create a product with 1 photo
        import base64
        sample_b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII="
        s.create_product({
            'sku': 'PHOTO-TEST-01',
            'catalog_id': 'PHOTO-TEST-01',
            'name': 'Vestido Con Foto',
            'category': 'Gala',
            'price_cents': 50000,
            'images': [{'data': sample_b64, 'name': 'test.png', 'type': 'image/png'}]
        })
        
        # Verify initial photo was persisted
        prod_before = s.db.execute("SELECT * FROM products WHERE sku='PHOTO-TEST-01'").fetchone()
        imgs_before = s.db.execute("SELECT * FROM product_images WHERE sku='PHOTO-TEST-01'").fetchall()
        self.assertIsNotNone(prod_before['image'], "Product must have an image initially")
        self.assertEqual(len(imgs_before), 1, "Product must have 1 image record initially")
        
        # 2. Simulate what app/app.js:1088-1095 sends when user edits product details (e.g. changes price)
        # stagedPhotos is [] because user didn't upload new photos
        staged_photos = []
        update_payload_from_appjs = {
            'sku': 'PHOTO-TEST-01',
            'version': prod_before['version'],
            'name': 'Vestido Con Foto Editado',
            'category': 'Gala',
            'price_cents': 55000,
            'cost_cents': None,
            'supplier_id': None,
            'location_id': 'location-main',
            'quantity': None,
            'size': '',
            'color': '',
            'note': '',
            'minimum_stock': 2,
            'images': [f for f in staged_photos] # -> []
        }
        
        # Call update_product as app.js does via saved("products/update", updatePayload)
        s.update_product(update_payload_from_appjs)
        
        # 3. Check what happened to product images
        prod_after = s.db.execute("SELECT * FROM products WHERE sku='PHOTO-TEST-01'").fetchone()
        imgs_after = s.db.execute("SELECT * FROM product_images WHERE sku='PHOTO-TEST-01'").fetchall()
        
        # EMPIRICAL OBSERVATION:
        # Existing photos must be retained when images=[] is passed!
        print("\n[EMPIRICAL EVIDENCE] prod_after['image']:", prod_after['image'])
        print("[EMPIRICAL EVIDENCE] len(imgs_after):", len(imgs_after))
        
        self.assertIsNotNone(prod_after['image'], "Existing cover image must be preserved by update_product when images=[] is passed")
        self.assertEqual(len(imgs_after), 1, "Existing product_images rows must be preserved by update_product when images=[] is passed")

if __name__ == '__main__':
    unittest.main()
