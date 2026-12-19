"""Use the repository secret only in the isolated signing step, never print it."""
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
POLICY = json.loads((ROOT / "android/signing-policy.json").read_text())
def run(args, env=None):
    return subprocess.run([str(a) for a in args], env=env, check=True,
                          capture_output=True, text=True).stdout

def main():
    bundle = json.loads(os.environ.get("CIVOLTEN_SIGNING_BUNDLE", ""))
    password = bundle["password"]
    if not re.fullmatch(r"[0-9a-f]{48}", password):
        raise ValueError("Formato inválido")
    key = base64.b64decode(bundle["keystore"], validate=True)
    if len(key) < 1000 or len(key) > 40000:
        raise ValueError("Formato inválido")
    env = dict(os.environ)
    env.pop("CIVOLTEN_SIGNING_BUNDLE", None)
    env["CIVOLTEN_SIGN_PASS"] = password
    with tempfile.TemporaryDirectory(prefix="civolten-sign-") as temp:
        path = Path(temp)
        store = path / "signing.p12"
        store.write_bytes(key)
        store.chmod(0o600)
        certificate = path / "public.der"
        run(["keytool","-exportcert","-storetype","PKCS12","-alias","civolten",
             "-keystore",store,"-storepass:env","CIVOLTEN_SIGN_PASS","-file",certificate], env)
        digest = hashlib.sha256(certificate.read_bytes()).hexdigest()
        if digest != POLICY["certificateSha256"]:
            raise ValueError("Certificado incompatível")
        print("Certificado permanente verificado: " + digest)
        if "--check" in sys.argv:
            return
        tools = Path(os.environ["ANDROID_HOME"]) / "build-tools/35.0.0"
        unsigned = ROOT / "android/app/build/outputs/apk/release/app-release-unsigned.apk"
        if not unsigned.is_file():
            raise ValueError("APK release não encontrado")
        aligned = path / "aligned.apk"
        output = ROOT / "apk"
        output.mkdir(exist_ok=True)
        apk = output / "CIVOLTEN.apk"
        run([tools/"zipalign","-f","4",unsigned,aligned])
        run([tools/"apksigner","sign","--ks",store,"--ks-type","PKCS12",
             "--ks-key-alias","civolten","--ks-pass","env:CIVOLTEN_SIGN_PASS",
             "--key-pass","env:CIVOLTEN_SIGN_PASS","--out",apk,aligned], env)
        result = run([tools/"apksigner","verify","--verbose","--print-certs",apk])
        if "Signer #1 certificate SHA-256 digest: "+digest not in result:
            raise ValueError("Assinatura incompatível")
        run([tools/"zipalign","-c","4",apk])
        badging = run([tools/"aapt","dump","badging",apk])
        gradle = (ROOT/"android/app/build.gradle").read_text()
        version = int(re.search(r"(?m)^\s*versionCode\s+(\d+)",gradle)[1])
        expected = "package: name='"+POLICY["applicationId"]+"' versionCode='"+str(version)+"'"
        if expected not in badging or version < POLICY["firstVersionCode"] or "application-debuggable" in badging:
            raise ValueError("Identificador, versão ou modo de compilação inválidos")
        (output/"SHA256.txt").write_text(hashlib.sha256(apk.read_bytes()).hexdigest()+"  CIVOLTEN.apk\n")
        (output/"IDENTIDADE.txt").write_text(POLICY["applicationId"]+"\nversionCode="+str(version)+"\ncertificateSha256="+digest+"\n")
        print("APK release verificado: "+POLICY["applicationId"]+" / "+str(version))
if __name__ == "__main__":
    try:
        main()
    except Exception:
        print("::error::Falha de assinatura ou identidade. Confira o secret, certificado e APK release.", file=sys.stderr)
        sys.exit(1)
