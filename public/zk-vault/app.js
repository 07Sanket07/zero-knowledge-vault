const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],worker=new Worker(URL.createObjectURL(new Blob([$('#crypto-worker-source').textContent],{type:'text/javascript'}))),files={enc:[],dec:[]};let seq=0,pending=new Map(),results=[],genPubJwk=null;try{const saved=localStorage.getItem('zkv-active-pub');if(saved)genPubJwk=JSON.parse(saved);}catch(_){}
const fmt=n=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:n<1073741824?`${(n/1048576).toFixed(1)} MB`:`${(n/1073741824).toFixed(2)} GB`, escape=s=>s.replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
if(!crypto?.subtle)$('#crypto-warning').hidden=false;
$$('.tab').forEach(b=>b.onclick=()=>{$$('.tab').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-selected',x===b)});$$('.panel').forEach(x=>{let yes=x.id===b.dataset.tab;x.hidden=!yes;x.classList.toggle('active',yes)})});
function draw(kind){let list=$(`#${kind}-list`);list.innerHTML=files[kind].map((f,i)=>`<div class="file-row"><span>${escape(f.name)}</span><small>${fmt(f.size)}</small><button aria-label="Remove ${escape(f.name)}" data-i="${i}">×</button></div>`).join('');$$(`#${kind}-list button`).forEach(b=>b.onclick=()=>{files[kind].splice(+b.dataset.i,1);draw(kind)})}
function add(kind,incoming){let a=[...incoming];if(kind==='dec')a=a.filter(f=>f.name.toLowerCase().endsWith('.enc'));files[kind].push(...a);draw(kind);if(a.some(f=>f.size>500*1024*1024))result(kind,'⚠️ Large files may take longer to process. Keep this tab open.',true)}
$$('.dropzone').forEach(z=>{let input=$('#'+z.dataset.input),kind=input.id.startsWith('enc')?'enc':input.id.startsWith('dec')?'dec':null;z.onclick=()=>input.click();input.onclick=e=>e.stopPropagation();z.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')input.click()};z.ondragover=e=>{e.preventDefault();z.classList.add('drag')};z.ondragleave=()=>z.classList.remove('drag');z.ondrop=e=>{e.preventDefault();z.classList.remove('drag');if(kind)add(kind,e.dataTransfer.files);else verify(e.dataTransfer.files[0])};input.onchange=()=>{if(kind)add(kind,input.files);else verify(input.files[0]);input.value=''}});
$('#enc-password').oninput=e=>{let p=e.target.value,score=(p.length>=12)+(p.length>=16)+(/[A-Z]/.test(p)&&/[a-z]/.test(p))+(/\d/.test(p)&&/[^\w]/.test(p));let n=score<2?1:score<4?2:3,colors=['#d54b58','#efa22e','#21a763'],words=['Weak','Medium','Strong'];$$('.strength i').forEach((x,i)=>x.style.background=i<n?colors[n-1]:'#e5e8f2');$('#strength-text').textContent=p?words[n-1]:'Choose a password'};
$('#encryption-mode').onchange=e=>{$('#password-mode').hidden=e.target.checked;$('#keypair-mode').hidden=!e.target.checked};
function setProgress(kind,n,label){let p=$(`#${kind}-progress`);p.hidden=false;p.querySelector('b').style.width=n+'%';p.querySelector('span').textContent=label;p.querySelector('strong').textContent=n+'%'}function result(kind,msg,error=false){$(`#${kind}-result`).innerHTML=`<div class="result ${error?'error':''}">${msg}</div>`}function download(data,name,type='application/octet-stream'){let u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function call(action,payload,kind){let id=++seq;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject,kind});worker.postMessage({action,id,...payload},payload.bytes?[payload.bytes]:[])})}
worker.onmessage=e=>{let m=e.data,p=pending.get(m.id);if(m.type==='progress'){if(p)setProgress(p.kind,m.n,m.label);return}if(!p)return;pending.delete(m.id);if(m.type==='error')p.reject(Error(m.error));else p.resolve(m)};
async function run(kind){if(!files[kind].length)return result(kind,'Choose at least one file first.',true);let pass=$(kind==='enc'?'#enc-password':'#dec-password').value,mode=$('#encryption-mode').checked,publicJwk;try{if(kind==='enc'&&!mode&&pass.length<12)throw Error('Use a password with at least 12 characters.');if(kind==='enc'&&mode){let f=$('#public-key').files[0];if(f){publicJwk=JSON.parse(await f.text())}else if(genPubJwk){publicJwk=genPubJwk}else{throw Error('Choose a recipient public key first.')}}let privateJwk;if(kind==='dec'&&$('#private-key').files[0])privateJwk=await unlockPrivate($('#private-key').files[0],pass);let started=performance.now(),out=[];for(let [i,f] of files[kind].entries()){setProgress(kind,0,`${kind==='enc'?'Encrypting':'Decrypting'} file ${i+1} of ${files[kind].length}…`);let bytes=await f.arrayBuffer(),m=await call(kind==='enc'?'encrypt':'decrypt',{bytes,name:f.name,password:pass,publicJwk,privateJwk},kind);download(m.blob,m.name);if(kind==='enc'&&window.parent!==window){window.parent.postMessage({type:'ZKV_ENCRYPTED',payload:{original_filename:f.name,encrypted_filename:m.name,file_size:f.size,encrypted_size:m.blob.byteLength,declared_media_type:f.type||'application/octet-stream',original_sha256:m.origHash||m.hash,encrypted_sha256:m.hash,encryption_mode:mode?'rsa-4096':'pbkdf2-aes-256-gcm',created_at:new Date(m.created).toISOString()}},window.location.origin);}out.push(m);setProgress(kind,100,`${kind==='enc'?'Encryption':'Decryption'} complete`)}let sec=((performance.now()-started)/1000).toFixed(1),action=kind==='enc'?'Encryption':'Decryption';results=out;result(kind,`<strong>✅ ${action} Complete!</strong><br>${out.length} file${out.length>1?'s':''} processed in ${sec}s and downloaded.<ul>${out.map(x=>`<li>${escape(x.name)} · ${fmt(x.blob.byteLength)}</li>`).join('')}</ul><button id="zip-download" class="secondary">Download all as ZIP</button>${kind==='enc'?'<p>Next steps: 1. Store your password safely. 2. Upload the .enc files anywhere. 3. Decrypt only in this vault.</p>':''}`);$('#zip-download').onclick=()=>download(makeZip(results),'vault-files.zip','application/zip');localStorage.setItem('zkv-last',new Date().toLocaleString());$('#last-run').textContent='Last activity: '+localStorage.getItem('zkv-last')}catch(e){result(kind,'❌ '+escape(e.message),true)}}
$('#encrypt-btn').onclick=()=>run('enc');$('#decrypt-btn').onclick=()=>run('dec');$$('.clear').forEach(b=>b.onclick=()=>{let k=b.dataset.target;files[k]=[];draw(k);$(`#${k}-result`).innerHTML='';$(`#${k}-progress`).hidden=true});
async function verify(file){if(!file)return;try{let bytes=await file.arrayBuffer(),m=await call('verify',{bytes},'verify');let status=m.ok?'✅ File integrity verified — Not tampered':'❌ File may be corrupted or tampered';$('#verify-result').innerHTML=`<div class="result ${m.ok?'':'error'}"><strong>${status}</strong><p>${m.ok?'The ciphertext SHA-256 audit hash matches the value stored in this container.':'The stored audit hash does not match the encrypted data. Do not decrypt this file.'}</p></div><dl class="verify-grid"><dt>Filename</dt><dd>${escape(file.name)}</dd><dt>File size</dt><dd>${fmt(file.size)}</dd><dt>SHA-256 hash</dt><dd><code>${m.hash}</code></dd><dt>Created timestamp</dt><dd>${new Date(m.time).toLocaleString()}</dd><dt>Encryption algorithm</dt><dd>AES-256-GCM</dd><dt>Key derivation</dt><dd>${m.mode?'RSA-OAEP-SHA256 (4096-bit)':'PBKDF2-HMAC-SHA256 (600,000 iterations)'}</dd></dl>`}catch(e){$('#verify-result').innerHTML=`<div class="result error">❌ ${escape(e.message)}</div>`}}
$('#generate-keys').onclick=async()=>{let pass=$('#key-password').value,button=$('#generate-keys');if(pass.length<12)return $('#key-status').textContent='Use a private-key password with at least 12 characters.';try{button.disabled=true;button.textContent='Generating RSA-4096 keys…';$('#key-status').textContent='Creating your key pair securely in this browser. This can take a few seconds…';let kp=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:4096,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']),pub=await crypto.subtle.exportKey('jwk',kp.publicKey),priv=await crypto.subtle.exportKey('jwk',kp.privateKey),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']),key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']),encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(priv))));genPubJwk=pub;localStorage.setItem('zkv-active-pub',JSON.stringify(pub));localStorage.setItem('zkv-active-pub-name','zero-knowledge-vault-public.pub');download(JSON.stringify({format:'ZKV-private-1',salt:[...salt],iv:[...iv],data:[...encrypted]}),'zero-knowledge-vault-private.key','application/json');setTimeout(()=>download(JSON.stringify(pub,null,2),'zero-knowledge-vault-public.pub','application/json'),350);if($('#download-pub-btn'))$('#download-pub-btn').hidden=false;if($('#active-pub-status'))$('#active-pub-status').textContent='✅ Active Public Key loaded: zero-knowledge-vault-public.pub';$('#key-status').textContent='✅ Key pair generated! Private key (.key) & Public key (.pub) saved, and public key is auto-loaded below.'}catch(e){$('#key-status').textContent='❌ RSA key generation failed: '+e.message}finally{button.disabled=false;button.textContent='Generate & Download RSA-4096 Key Pair'}};
async function unlockPrivate(file,password){if(!password)throw Error('Enter the private-key password');let o=JSON.parse(await file.text());if(o.format!=='ZKV-private-1')throw Error('Invalid private key file');let base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']),key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:new Uint8Array(o.salt),iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']),raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(o.iv)},key,new Uint8Array(o.data));return JSON.parse(new TextDecoder().decode(raw))}
function makeZip(entries){let enc=new TextEncoder(),parts=[],central=[],offset=0;for(let item of entries){let name=enc.encode(item.name),data=new Uint8Array(item.blob),crc=crc32(data),local=new Uint8Array(30+name.length+data.length),v=new DataView(local.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.set(name,30);local.set(data,30+name.length);let dir=new Uint8Array(46+name.length),d=new DataView(dir.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint32(16,crc,true);d.setUint32(20,data.length,true);d.setUint32(24,data.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);dir.set(name,46);parts.push(local);central.push(dir);offset+=local.length}let size=central.reduce((n,p)=>n+p.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'})}function crc32(a){let c=~0;for(let b of a){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(~c)>>>0}
$('#theme').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('zkv-dark',document.body.classList.contains('dark'))};if(localStorage.getItem('zkv-dark')==='true')document.body.classList.add('dark');if(localStorage.getItem('zkv-last'))$('#last-run').textContent='Last activity: '+localStorage.getItem('zkv-last');if('serviceWorker'in navigator)navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister()));

(function syncPubUi(){const st=$('#active-pub-status'),dl=$('#download-pub-btn'),inp=$('#public-key');if(genPubJwk){if(st)st.textContent='✅ Active Public Key loaded: '+(localStorage.getItem('zkv-active-pub-name')||'zero-knowledge-vault-public.pub');if(dl)dl.hidden=false;}if(dl)dl.onclick=()=>{if(genPubJwk)download(JSON.stringify(genPubJwk,null,2),localStorage.getItem('zkv-active-pub-name')||'zero-knowledge-vault-public.pub','application/json');};if(inp)inp.onchange=async()=>{const f=inp.files?.[0];if(!f)return;try{const parsed=JSON.parse(await f.text());if(!parsed.n||!parsed.e)throw Error('Invalid .pub JWK file');genPubJwk=parsed;localStorage.setItem('zkv-active-pub',JSON.stringify(parsed));localStorage.setItem('zkv-active-pub-name',f.name);if(st)st.textContent='✅ Active Public Key loaded: '+f.name;if(dl)dl.hidden=false;}catch(err){if(st)st.textContent='❌ Invalid public key file: '+err.message;}};})();

// === Sync Theme & Language from Parent Forensic Vault Header ===
(function () {
  const HI_MAP = [
    ["Choose File", "\u092b\u093c\u093e\u0907\u0932 \u091a\u0941\u0928\u0947\u0902"],
    ["No file chosen", "\u0915\u094b\u0908 \u092b\u093c\u093e\u0907\u0932 \u0928\u0939\u0940\u0902 \u091a\u0941\u0928\u0940 \u0917\u0908"],
    ["Your password and file contents never leave this device. A unique random key encrypts each file, and that key is protected by your password or a recipient’s RSA public key.", "आपकोीा पासवर्ड और फ़ाइल कोी सामग्री कोभी भी इस डिवाइस से बाहर नहीं जातोी। एको अनूठी रैंडम कोुंजी प्रतो्याेको फ़ाइल कोो एन्को्रिप्ट कोरतोाी है, और वह कोुंजी आपकोीे पासवर्ड याा प्राप्तोकोर्तोा कोी RSA पब्लिको कोुंजी से सुरको्षितो रहोतोीी है।"],
    ["Your password and file contents never leave this device. A unique random key encrypts each file, and that key is protected by your password or a recipient's RSA public key.", "आपकोीा पासवर्ड और फ़ाइल कोी सामग्री कोभी भी इस डिवाइस से बाहर नहीं जातोी। एको अनूठी रैंडम कोुंजी प्रतो्याेको फ़ाइल कोो एन्को्रिप्ट कोरतोाी है, और वह कोुंजी आपकोीे पासवर्ड याा प्राप्तोकोर्तोा कोी RSA पब्लिको कोुंजी से सुरको्षितो रहोतोीी है।"],
    ["No. Upload only the downloaded .enc file; decrypt it locally when needed.", "नहीं। कोेवल डाउनलोड कोी गई .enc फ़ाइल अपलोड कोरें; ज़रूरतो पड़ने पर इसे लोकोली डिको्रिप्ट कोरें।"],
    // Longest full phrases FIRST
    ["How it works: Your files are encrypted 100% in your browser using AES-256-GCM. The encrypted output can be safely uploaded to Google Drive, AWS, Azure, Dropbox, or any cloud service. No data is sent to our servers.", "याह कोैसे कोाम कोरतोाा है: आपकोीी फ़ाइलें AES-256-GCM कोा उपयाोग कोरकोे आपकोीे ब्राउज़र में 100% एन्को्रिप्ट होतोी हैं। एन्को्रिप्टेड आउटपुट कोो Google Drive, AWS, Azure, Dropbox याा कोिसी भी को्लाउड सेवा पर सुरको्षितो रूप से अपलोड कोियाा जा सकोतोा है। हमारे सर्वर पर कोोई डेटा नहीं भेजा जातोा है।"],
    ["If you lose your password, your encrypted files cannot be recovered. This ensures true zero-knowledge privacy.", "यादिि आप अपनाा पासवर्ड भूल जातोे हैं, तोो आपकोीी एन्को्रिप्टेड फ़ाइलें वापस नहीं लाई जा सकोतोीं। याह सच्ची ज़ीरो-नॉलेज गोपनीयातोा सुनिश्चितो कोरतोाा है।"],
    ["AES-256-GCM • PBKDF2-HMAC-SHA256 (600,000 iterations) • 96-bit Random IV • SHA-256 Integrity", "AES-256-GCM • PBKDF2-HMAC-SHA256 (600,000 इटरेशन) • 96-बिट रैंडम IV • SHA-256 अखंडतोा"],
    ["Remember this password! Without it, your files cannot be decrypted.", "इस पासवर्ड कोो यााद रखें! इसकोे बिना आपकोीी फ़ाइलें डिको्रिप्ट नहीं कोी जा सकोतोीं।"],
    ["Check the tamper-evident SHA-256 audit hash without exposing any data.", "कोोई भी डेटा उजागर कोिए बिना छेड़छाड़-रोधी SHA-256 ऑडिट हैश जांचें।"],
    ["Protected in your browser before a download begins.", "डाउनलोड शुरू होने से पहले आपकोीे ब्राउज़र में सुरको्षितो।"],
    ["Supports any file type • Any size • Multiple files", "कोिसी भी फ़ाइल प्रकोार कोा समर्थन • कोोई भी आकोार • एकोाधिको फ़ाइलें"],
    ["Drag & drop files here or click to browse", "फ़ाइलें याहाँ खींचकोर छोड़ें याा ब्राउज़ कोरने कोे लिए को्लिको कोरें"],
    ["Enter a strong password (min 12 characters)", "एको मज़बूतो पासवर्ड दर्ज कोरें (कोम से कोम 12 अको्षर)"],
    ["Drop .enc file to verify integrity", "अखंडतोा सतो्याापितो कोरने कोे लिए .enc फ़ाइल याहाँ छोड़ें"],
    ["How does zero-knowledge encryption work?", "ज़ीरो-नॉलेज एन्को्रिप्शन कोैसे कोाम कोरतोाा है?"],
    ["Can my cloud provider read my files?", "को्यााा मेरीा को्लाउड प्रदातोा मेरीी फ़ाइलें पढ़ सकोतोा है?"],
    ["One encrypted vault file", "एको एन्को्रिप्टेड वॉल्ट फ़ाइल"],
    ["Verify encrypted file", "एन्को्रिप्टेड फ़ाइल सतो्याापितो कोरें"],
    ["Zero-Knowledge Vault", "ज़ीरो-नॉलेज वॉल्ट"],
    ["Encryption password", "एन्को्रिप्शन पासवर्ड"],
    ["Decryption password", "डिको्रिप्शन पासवर्ड"],
    ["Server knows nothing", "सर्वर कोुछ नहीं जानतोा"],
    ["Choose a password", "पासवर्ड चुनें"],
    ["Client-Side Only", "कोेवल को्लाइंट-साइड"],
    ["Encrypt locally", "लोकोली एन्को्रिप्ट कोरें"],
    ["Upload anywhere", "कोहीं भी अपलोड कोरें"],
    ["Verify integrity", "अखंडतोा सतो्याापितो कोरें"],
    ["Encrypt files", "फ़ाइलें एन्को्रिप्ट कोरें"],
    ["Decrypt files", "फ़ाइलें डिको्रिप्ट कोरें"],
    ["Key Pair Mode", "कोी-पेयार मोड"],
    ["Last activity:", "अंतोिम गतोिविधि:"],
    ["Drop files here", "फ़ाइलें याहाँ छोड़ें"],
    ["Select file", "फ़ाइल चुनें"],
    ["encryption", "एन्को्रिप्शन"],
    ["encrypted", "एन्को्रिप्टेड"],
    ["decryption", "डिको्रिप्शन"],
    ["decrypted", "डिको्रिप्टेड"],
    ["Support", "सहायातोा"],
    ["Encrypt", "एन्को्रिप्ट"],
    ["Decrypt", "डिको्रिप्ट"],
    ["Verify", "सतो्याापितो कोरें"],
    ["Password", "पासवर्ड"],
    ["Download", "डाउनलोड"],
  ];

  HI_MAP.sort((a, b) => b[0].length - a[0].length);

  const origText = new WeakMap();
  const origPlaceholder = new WeakMap();

  function translateString(str, lang) {
    if (typeof lang !== "string" || !lang.toLowerCase().startsWith("hi")) return str;
    let out = str;
    const HI_PHRASE_OVERRIDES = [
      ["Enter the password used for encryption", "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u0915\u0947 \u0932\u093f\u090f \u0909\u092a\u092f\u094b\u0917 \u0915\u093f\u092f\u093e \u0917\u092f\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0926\u0930\u094d\u091c \u0915\u0930\u0947\u0902"],
      ["Private key (.key, for key-pair files)", "\u0928\u093f\u091c\u0940 \u0915\u0941\u0902\u091c\u0940 (.key, \u0915\u0941\u0902\u091c\u0940-\u092f\u0941\u0917\u094d\u092e \u092b\u093c\u093e\u0907\u0932\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f)"],
      ["Drag & drop .enc files here", ".enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u092f\u0939\u093e\u0901 \u0916\u0940\u0902\u091a\u0947\u0902 \u0914\u0930 \u091b\u094b\u0921\u093c\u0947\u0902"],
      ["Only .enc files \u2022 Multiple selection supported", "\u0915\u0947\u0935\u0932 .enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u2022 \u090f\u0915\u093e\u0927\u093f\u0915 \u091a\u092f\u0928 \u0938\u092e\u0930\u094d\u0925\u093f\u0924"],
      ["Clear All", "\u0938\u092d\u0940 \u0938\u093e\u092b\u093c \u0915\u0930\u0947\u0902"]
    ];
    const norm = out.replace(/\s+/g, " ").trim();
    for (const [en, hi] of HI_PHRASE_OVERRIDES) {
      if (norm.toLowerCase() === en.toLowerCase()) return hi;
    }
    if (/password.*encryption|पासवर्ड.*एन्को्रिप्शन|पसवर.*एन.*को.*रप/i.test(norm)) {
      return "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u0915\u0947 \u0932\u093f\u090f \u0909\u092a\u092f\u094b\u0917 \u0915\u093f\u092f\u093e \u0917\u092f\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0926\u0930\u094d\u091c \u0915\u0930\u0947\u0902";
    }
    if (/private key.*\.key|नज कोुंज/i.test(norm)) {
      return "\u0928\u093f\u091c\u0940 \u0915\u0941\u0902\u091c\u0940 (.key, \u0915\u0941\u0902\u091c\u0940-\u092f\u0941\u0917\u094d\u092e \u092b\u093c\u093e\u0907\u0932\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f)";
    }
    if (/drag.*drop.*\.enc|फ़ाइलें याहाँ खंचें/i.test(norm)) {
      return ".enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u092f\u0939\u093e\u0901 \u0916\u0940\u0902\u091a\u0947\u0902 \u0914\u0930 \u091b\u094b\u0921\u093c\u0947\u0902";
    }
    if (/multiple selection supported|एकोाधिको चयान समर्थतो/i.test(norm)) {
      return "\u0915\u0947\u0935\u0932 .enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u2022 \u090f\u0915\u093e\u0927\u093f\u0915 \u091a\u092f\u0928 \u0938\u092e\u0930\u094d\u0925\u093f\u0924";
    }
    if (/^clear all$|^सभ सफ़ कोरें$/i.test(norm)) {
      return "\u0938\u092d\u0940 \u0938\u093e\u092b\u093c \u0915\u0930\u0947\u0902";
    }

    for (const [en, hi] of HI_MAP) {
      const escaped = en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const isSingleWord = /^[A-Za-z]+$/.test(en);
      const rx = new RegExp(isSingleWord ? "\\b" + escaped + "\\b" : escaped, "gi");
      out = out.replace(rx, hi);
    }
    return out;
  }


  const EN_DECRYPT_DEFAULTS = {
    placeholder: "Enter the password used for encryption",
    keyHelper: " Private key (.key, for key-pair files)",
    dropStrong: "Drag & drop .enc files here",
    dropSmall: "Only .enc files \u2022 Multiple selection supported",
    clearBtn: "Clear All",
    heading: "Decrypt files",
    passLabel: "Decryption Password",
    decryptBtn: "\uD83D\uDD13 Decrypt & Download",
  };

  function syncClearButtons(lang) {
    const isHi = typeof lang === "string" && lang.toLowerCase().startsWith("hi");
    document
      .querySelectorAll("button.clear, [data-target='enc'].clear, [data-target='dec'].clear")
      .forEach((btn) => {
        btn.textContent = isHi
          ? "\u0938\u092d\u0940 \u0938\u093e\u092b\u093c \u0915\u0930\u0947\u0902"
          : EN_DECRYPT_DEFAULTS.clearBtn;
      });
  }

  function applyDecryptHindiOverrides(lang) {
    syncClearButtons(lang);
    const dec = document.querySelector("#decrypt");
    if (!dec) return;
    const isHi = typeof lang === "string" && lang.toLowerCase().startsWith("hi");

    const pass = dec.querySelector("#dec-password");
    if (pass) {
      pass.setAttribute(
        "placeholder",
        isHi
          ? "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u0915\u0947 \u0932\u093f\u090f \u0909\u092a\u092f\u094b\u0917 \u0915\u093f\u092f\u093e \u0917\u092f\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0926\u0930\u094d\u091c \u0915\u0930\u0947\u0902"
          : EN_DECRYPT_DEFAULTS.placeholder
      );
    }

    const keyBox = dec.querySelector(".key-picker-label, .key-unlock, .key-unlock label");
    if (keyBox) {
      const helper = keyBox.querySelector("small, .hint, span:not(.file-name)") || keyBox;
      const textNodes = [...helper.childNodes].filter(
        (n) => n.nodeType === Node.TEXT_NODE && n.nodeValue && n.nodeValue.trim()
      );
      const keyText = isHi
        ? " \u0928\u093f\u091c\u0940 \u0915\u0941\u0902\u091c\u0940 (.key, \u0915\u0941\u0902\u091c\u0940-\u092f\u0941\u0917\u094d\u092e \u092b\u093c\u093e\u0907\u0932\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f)"
        : EN_DECRYPT_DEFAULTS.keyHelper;
      if (textNodes.length) {
        textNodes[textNodes.length - 1].nodeValue = keyText;
        for (let i = 0; i < textNodes.length - 1; i++) textNodes[i].nodeValue = "";
      }
    }

    const dropStrong = dec.querySelector(".dropzone strong");
    if (dropStrong) {
      dropStrong.textContent = isHi
        ? ".enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u092f\u0939\u093e\u0901 \u0916\u0940\u0902\u091a\u0947\u0902 \u0914\u0930 \u091b\u094b\u0921\u093c\u0947\u0902"
        : EN_DECRYPT_DEFAULTS.dropStrong;
    }

    const dropSmall = dec.querySelector(".dropzone small");
    if (dropSmall) {
      dropSmall.textContent = isHi
        ? "\u0915\u0947\u0935\u0932 .enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u2022 \u090f\u0915\u093e\u0927\u093f\u0915 \u091a\u092f\u0928 \u0938\u092e\u0930\u094d\u0925\u093f\u0924"
        : EN_DECRYPT_DEFAULTS.dropSmall;
    }

    const clearBtn = dec.querySelector("button.clear, [data-target='dec'].clear");
    if (clearBtn) {
      clearBtn.textContent = isHi
        ? "\u0938\u092d\u0940 \u0938\u093e\u092b\u093c \u0915\u0930\u0947\u0902"
        : EN_DECRYPT_DEFAULTS.clearBtn;
    }

    const h2 = dec.querySelector("h2");
    if (h2) {
      h2.textContent = isHi
        ? "\u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0947\u0902"
        : EN_DECRYPT_DEFAULTS.heading;
    }

    const passLabel = dec.querySelector('label[for="dec-password"]');
    if (passLabel) {
      passLabel.textContent = isHi
        ? "\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u092a\u093e\u0938\u0935\u0930\u094d\u0921"
        : EN_DECRYPT_DEFAULTS.passLabel;
    }

    const decBtn = dec.querySelector("#decrypt-btn");
    if (decBtn) {
      decBtn.textContent = isHi
        ? "\uD83D\uDD13 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0914\u0930 \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0915\u0930\u0947\u0902"
        : EN_DECRYPT_DEFAULTS.decryptBtn;
    }
  }

  function applyPrefs(theme, lang) {
    if (theme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
      document.body.classList.remove("dark");
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      document.body.classList.add("dark");
    }
    localStorage.setItem("zkv-dark", theme === "dark" ? "true" : "false");
    document.documentElement.setAttribute("lang", (typeof lang === "string" && lang.toLowerCase().startsWith("hi")) ? "hi" : "en");

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !n.nodeValue.trim()) continue;
      if (!origText.has(n)) origText.set(n, n.nodeValue);
      const base = origText.get(n);
      n.nodeValue = (typeof lang === "string" && lang.toLowerCase().startsWith("hi")) ? translateString(base, "hi") : base;
    }

    document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((el) => {
      if (!origPlaceholder.has(el)) origPlaceholder.set(el, el.getAttribute("placeholder") || "");
      const base = origPlaceholder.get(el);
      el.setAttribute("placeholder", (typeof lang === "string" && lang.toLowerCase().startsWith("hi")) ? translateString(base, "hi") : base);
    });
    applyDecryptHindiOverrides(lang);
    if (typeof window.__zkvSyncFilePickers === 'function') window.__zkvSyncFilePickers();
      applyDecryptHindiOverrides(lang);
    applyDecryptHindiOverrides(lang);
  }

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data && event.data.type === "ZKV_PREFS") {
      const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
      const currentLang = document.documentElement.getAttribute("lang") || "en";
      const nextTheme = event.data.theme === "light" || event.data.theme === "dark" ? event.data.theme : currentTheme;
      const rawLang = typeof event.data.lang === "string" ? event.data.lang.toLowerCase() : "";
      const nextLang = rawLang.startsWith("hi") ? "hi" : rawLang.startsWith("en") ? "en" : currentLang;
      localStorage.setItem("vault_theme", nextTheme);
      localStorage.setItem("vault_lang", nextLang);
      applyPrefs(nextTheme, nextLang);
    }
  });

  const initTheme =
    localStorage.getItem("vault_theme") ||
    (localStorage.getItem("zkv-dark") === "false" ? "light" : "dark");
  const initLang = localStorage.getItem("vault_lang") || "en";
  applyPrefs(initTheme, initLang);
})();


(function bindLocalizedFilePickers(){
  const labels = {
    en: { choose: 'Choose File', empty: 'No file chosen' },
    hi: { choose: '\u092b\u093c\u093e\u0907\u0932 \u091a\u0941\u0928\u0947\u0902', empty: '\u0915\u094b\u0908 \u092b\u093c\u093e\u0907\u0932 \u0928\u0939\u0940\u0902 \u091a\u0941\u0928\u0940 \u0917\u0908' },
  };
  const normLang = (v) => (typeof v === 'string' && v.toLowerCase().startsWith('hi') ? 'hi' : 'en');
  const getLang = () => {
    const htmlLang = document.documentElement.getAttribute('lang');
    if (htmlLang) return normLang(htmlLang);
    try {
      const prefs = JSON.parse(localStorage.getItem('ZKV_PREFS') || '{}');
      if (prefs.lang) return normLang(prefs.lang);
    } catch {}
    return normLang(localStorage.getItem('vault_lang'));
  };

  const syncAll = () => {
    const lang = getLang();
    document.querySelectorAll('.zkv-file-picker').forEach((wrap) => {
      const input = wrap.querySelector('input[type="file"]');
      const btn = wrap.querySelector('.zkv-file-btn');
      const status = wrap.querySelector('.zkv-file-status');
      if (!input || !btn || !status) return;
      btn.textContent = labels[lang].choose;
      const filesList = input.files ? Array.from(input.files) : [];
      status.textContent = filesList.length
        ? (filesList.length > 1 ? lang === 'hi' ? `${filesList.length} \u092b\u093c\u093e\u0907\u0932\u0947\u0902` : `${filesList.length} files` : filesList[0].name)
        : labels[lang].empty;
    });
  };

  document.querySelectorAll('input[type="file"]').forEach((input) => {
    if (input.dataset.zkvPickerBound) return;
    input.dataset.zkvPickerBound = '1';
    const wrap = document.createElement('span');
    wrap.className = 'zkv-file-picker';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'secondary zkv-file-btn';
    const status = document.createElement('span');
    status.className = 'zkv-file-status';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      input.click();
    });
    input.addEventListener('change', syncAll);
    input.parentNode.insertBefore(wrap, input);
    wrap.append(btn, status);
    input.classList.add('zkv-sr-file');
    wrap.appendChild(input);
  });

  // Re-run whenever tabs are clicked, postMessage prefs arrive, or DOM mutates
  document.querySelectorAll('[data-tab], .tab, button').forEach((el) => {
    if (el.dataset.zkvTabSync) return;
    el.dataset.zkvTabSync = '1';
    el.addEventListener('click', () => setTimeout(syncAll, 0));
  });
  window.addEventListener('message', (ev) => {
    if (ev.data && ev.data.type === 'ZKV_PREFS') setTimeout(syncAll, 0);
  });
  window.__zkvSyncFilePickers = syncAll;
  const bindAllInputs = () => {
    document.querySelectorAll('input[type="file"]').forEach((input) => {
      if (input.dataset.zkvPickerBound) return;
      input.dataset.zkvPickerBound = '1';
      const wrap = document.createElement('span');
      wrap.className = 'zkv-file-picker';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'secondary zkv-file-btn';
      const status = document.createElement('span');
      status.className = 'zkv-file-status';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        input.click();
      });
      input.addEventListener('change', syncAll);
      input.parentNode.insertBefore(wrap, input);
      wrap.append(btn, status);
      input.classList.add('zkv-sr-file');
      wrap.appendChild(input);
    });
  };
  window.addEventListener('storage', (ev) => {
    if (!ev.key || ['vault_lang', 'ZKV_PREFS'].includes(ev.key)) setTimeout(syncAll, 0);
  });
  let zkvSyncQueued = false;
  const scheduleSync = () => {
    if (zkvSyncQueued) return;
    zkvSyncQueued = true;
    requestAnimationFrame(() => {
      zkvSyncQueued = false;
      mo.disconnect();
      try {
        bindAllInputs();
        syncAll();
      } finally {
        observeLang();
      }
    });
  };
  const mo = new MutationObserver(scheduleSync);
  const observeLang = () => {
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  };
  observeLang();
  window.addEventListener('hashchange', scheduleSync);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) scheduleSync();
  });
  bindAllInputs();
  syncAll();
})();
