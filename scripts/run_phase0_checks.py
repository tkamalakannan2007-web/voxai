import sys
import os
import subprocess

def run_checks():
    print("=" * 60)
    print("VOXSHIELD AI - PHASE 0 VERIFICATION SUITE")
    print("=" * 60)
    
    # 1. Environment & Path Inspection
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    sys.path.insert(0, root_dir)
    sys.path.insert(0, os.path.join(root_dir, "backend"))
    
    print(f"[1/4] Workspace Root: {root_dir}")
    assert os.path.exists(os.path.join(root_dir, ".env")), "FAILED: .env file missing"
    print("  [OK] Environment file (.env) exists")

    # 2. Config & Backend Initialization
    from app.config import settings
    print(f"[2/4] Backend Settings Loaded: {settings.PROJECT_NAME}")
    print(f"  [OK] Database URL: {settings.DATABASE_URL}")
    print(f"  [OK] Chunk Duration: {settings.CHUNK_SECONDS}s")

    # 3. Model Contract Test
    from ml.contract_check import verify_model_contract
    contract_res = verify_model_contract()
    print(f"[3/4] Model Contract Check: Status = {contract_res['status']}")
    if contract_res["errors"]:
        print(f"  [ERROR] Contract Errors: {contract_res['errors']}")
        sys.exit(1)
    else:
        print("  [OK] Model contract check passed cleanly")

    # 4. Frontend Build Validation Check
    print("[4/4] Verifying Frontend Structure...")
    frontend_dir = os.path.join(root_dir, "frontend")
    assert os.path.exists(os.path.join(frontend_dir, "package.json")), "FAILED: package.json missing"
    assert os.path.exists(os.path.join(frontend_dir, "src", "App.tsx")), "FAILED: App.tsx missing"
    print("  [OK] Frontend source files verified")

    print("\n" + "=" * 60)
    print("PHASE 0 VERIFICATION COMPLETED SUCCESSFULLY!")
    print("=" * 60)

if __name__ == "__main__":
    run_checks()
