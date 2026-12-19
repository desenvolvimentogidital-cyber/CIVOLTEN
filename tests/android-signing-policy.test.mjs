import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('APK usa pacote e certificado permanentes; sem alternância de pacote',()=>{
 const gradle=read('android/app/build.gradle'), policy=JSON.parse(read('android/signing-policy.json'));
 assert.equal(policy.applicationId,'br.com.civolten.app');
 assert.match(policy.certificateSha256,/^[0-9a-f]{64}$/);
 assert.ok(gradle.includes("applicationId '"+policy.applicationId+"'"));
 assert.ok(Number(gradle.match(/versionCode\s+(\d+)/)[1])>=policy.firstVersionCode);
 assert.doesNotMatch(gradle,/applicationIdSuffix|parallelInstall/);
 const workflow=read('.github/workflows/android-apk.yml');
 assert.match(workflow,/assembleRelease/);
 assert.match(workflow,/CIVOLTEN_SIGNING_BUNDLE/);
 assert.doesNotMatch(workflow,/assembleDebug|upload-artifact.*keystore/i);
});
