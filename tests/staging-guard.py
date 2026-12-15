import json
from pathlib import Path
import runpy
import unittest

tools = runpy.run_path(str(Path(__file__).resolve().parents[1] / "tools/staging-apk.py"))
make = tools["staging_config"]
staging = "s" * 20
production = "p" * 20
origin = f"https://{staging}.supabase.co"
prod_host = f"{production}.supabase.co"
prod_key = "sb_publishable_prod_fixture"


class StagingGuard(unittest.TestCase):
    def test_exact_origin_and_public_key(self):
        result = make(staging, origin, "sb_publishable_test_fixture", prod_host, prod_key)
        config = json.loads(result.partition("window.BIRGA_CONFIG = ")[2].strip().removesuffix(";"))
        self.assertEqual(config["apiUrl"], origin)
        self.assertEqual(set(config), {"backend", "apiUrl", "anonKey"})

    def test_rejects_unsafe_or_ambiguous_inputs(self):
        for ref, url, key, host in [
            (production, f"https://{prod_host}", "sb_publishable_test", prod_host),
            (staging, f"https://{prod_host}", "sb_publishable_test", prod_host),
            (staging, origin + "/anything", "sb_publishable_test", prod_host),
            (staging, origin + ".example.com", "sb_publishable_test", prod_host),
            (staging, origin.replace("https:", "http:"), "sb_publishable_test", prod_host),
            (staging, origin, prod_key, prod_host),
            (staging, origin, "sb_secret_test", prod_host),
            (staging, origin, "sb_publishable_test", ""),
        ]:
            with self.subTest(ref=ref, url=url, host=host):
                with self.assertRaises(ValueError):
                    make(ref, url, key, host, prod_key)


if __name__ == "__main__":
    unittest.main()
