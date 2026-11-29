(() => {
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const resources=[
    {type:'IDENTITY',title:'Disability certificate & UDID',text:'Apply for or track a UDID identity card and disability certificate through the official national service.',url:'https://swavlambancard.gov.in/',action:'Open UDID portal',icon:'◎'},
    {type:'MAHARASHTRA',title:'Find eligible state schemes',text:'Search Maharashtra’s Divyang Sahayak portal for benefits by district, department, and eligibility. Portal information and application requirements can change.',url:'https://divyangsahayak.maharashtra.gov.in/site/new-schemes',action:'Search state schemes',icon:'⌕'},
    {type:'PENSION SUPPORT',title:'Disability pension information',text:'Review current central and Maharashtra special-assistance pension pathways on the state Social Justice department site. Confirm eligibility with the responsible office.',url:'https://sjsa.maharashtra.gov.in/en/service/special-assistance-schemes/',action:'View pension pathways',icon:'₹'},
    {type:'EDUCATION',title:'Scholarships for learners with disabilities',text:'Start with Maharashtra’s disability scholarship information and the official MahaDBT portal for applications and status.',url:'https://depwd.maharashtra.gov.in/en/scheme/2-post-matric-scholarship-for-students-with-disabilities/',secondary:'https://mahadbt.maharashtra.gov.in/login/login',action:'View scholarship details',icon:'▧'},
    {type:'MOBILITY & AIDS',title:'Wheelchairs, artificial limbs & assistive devices',text:'Review official ADIP information and contact ALIMCO or an implementing agency to ask about wheelchairs, artificial limbs, fitting, availability, and eligibility.',url:'https://depwd.maharashtra.gov.in/en/scheme/7-scheme-of-assistance-to-disabled-persons-for-purchase-fitting-of-aids-appliances-adip-scheme/',secondary:'https://www.alimco.in/',action:'Explore ADIP scheme',icon:'♿'},
    {type:'TRAVEL SUPPORT',title:'Rail travel concession ID',text:'Use the Indian Railways Divyangjan ID portal to review the current concession-card process and eligible categories. Confirm documents and current rules with the railway authority.',url:'https://divyangjanid.indianrail.gov.in/',action:'Review rail travel support',icon:'↗'},
    {type:'PUNE & DISTRICTS',title:'Rehabilitation and local support',text:'Use Maharashtra’s Divyang Sahayak service finder for schools and hospitals, and the state department’s official links for the Commissionerate for Persons with Disabilities in Pune.',url:'https://divyangsahayak.maharashtra.gov.in/site/',secondary:'https://depwd.maharashtra.gov.in/en/important-links/',action:'Find local services',icon:'⌖'},
    {type:'SKILLS & EMPLOYMENT',title:'Accessible training and job pathways',text:'PM-DAKSH-DEPwD connects learners with disability-inclusive skill training and employment resources. Check its current training partners and job listings.',url:'https://pmdaksh.depwd.gov.in/login',action:'Explore PM-DAKSH',icon:'↗'},
    {type:'PHYSIOTHERAPY',title:'Rehabilitation service directory',text:'Search the state service portal for current hospital and rehabilitation options near your district; confirm therapy availability and referral requirements directly.',url:'https://divyangsahayak.maharashtra.gov.in/site/',secondary:'https://depwd.maharashtra.gov.in/en/important-links/',action:'Search local services',icon:'＋'}
  ];
  window.careers=function(){return `<section class="pagehero"><div class="wrap"><span class="tag">MAHARASHTRA · PUNE · INDIA</span><h1 style="font-size:clamp(2.5rem,5vw,4rem);margin-top:15px">Find support for<br><span class="purple">what comes next.</span></h1><p>Official starting points for identity services, education, assistive aids, rehabilitation, pensions, training, and employment.</p><div class="resource-meta"><span>↗ Official government and service links</span><span>Updated ${new Date().toLocaleDateString('en-IN',{year:'numeric',month:'long'})}</span></div></div></section><section class="section"><div class="wrap"><div class="resource-search"><input class="input" placeholder="Search schemes, services, careers…" aria-label="Search schemes and services" oninput="filterLearnEasyResources(this.value)"><span>Use the official source to confirm current eligibility, documents, availability, and deadlines.</span></div><aside class="resource-start"><div><h2>Not sure where to start?</h2><p>Get your UDID card first. Many disability schemes and scholarships ask for it when you apply.</p></div><a class="btn" href="https://swavlambancard.gov.in/" target="_blank" rel="noopener noreferrer">Open UDID portal ↗</a></aside><div class="resource-grid">${resources.map((item,i)=>`<article class="resource-card" data-resource="${esc((item.type+' '+item.title+' '+item.text).toLowerCase())}"><div class="resource-icon">${item.icon}</div><span class="tag">${item.type}</span><h2>${item.title}</h2><p>${item.text}</p><div class="resource-links"><a class="btn secondary small" href="${item.url}" target="_blank" rel="noopener noreferrer">${item.action} ↗</a>${item.secondary?`<a class="resource-secondary" href="${item.secondary}" target="_blank" rel="noopener noreferrer">Related official link ↗</a>`:''}</div></article>`).join('')}</div><div class="notice resource-disclaimer"><b>Before applying</b><p>Program availability, benefits, eligibility, and application windows may change. LearnEasy is a signposting service and does not determine eligibility or provide medical advice. Confirm current details directly with the named authority or service provider.</p></div></div></section>`;};
  window.filterLearnEasyResources=q=>document.querySelectorAll('.resource-card').forEach(card=>card.hidden=!card.dataset.resource.includes(q.toLowerCase()));
  window.certificatePage=function(){const auth=window.LEARNEASY_AUTH?.state;const signed=!!auth?.user;return `<section class="pagehero"><div class="wrap"><h1 style="font-size:clamp(2.2rem,5vw,3.6rem);margin-top:15px">A milestone worth celebrating.</h1><p>You earn a certificate for every level you finish, and one more for completing the whole course.</p></div></section><section class="section"><div class="wrap"><div id="earned-certificates">${signed?'<div class="notice">Loading your verified certificates…</div>':'<div class="notice">Sign in to see certificates earned from your account. The preview certificate is not a verified award.</div>'}</div></div></section>`;};
  window.printLearnEasyCertificate=button=>{
    const card=button?.closest?.('.earned-certificate');
    document.body.classList.add('printing-one-certificate');
    document.querySelectorAll('.earned-certificate.print-this').forEach(el=>el.classList.remove('print-this'));
    card?.classList.add('print-this');
    const cleanup=()=>{document.body.classList.remove('printing-one-certificate');card?.classList.remove('print-this');window.removeEventListener('afterprint',cleanup);};
    window.addEventListener('afterprint',cleanup);
    window.print();
  };
  const certificateLabels=cert=>cert.level==='course'?{badge:'COURSE COMPLETION',title:cert.courseTitle,line:'for completing every lesson in all three levels of the LearnEasy learning path.',file:`${cert.courseTitle} - Complete course`}:{badge:`${cert.levelTitle.toUpperCase()} LEVEL`,title:cert.courseTitle,line:`for completing all lessons in the ${cert.levelTitle} level of the LearnEasy learning path.`,file:`${cert.courseTitle} - ${cert.levelTitle} level`};
  // Draws the certificate on a canvas and saves it as a PNG so learners can keep or share it without a print dialog.
  window.downloadLearnEasyCertificate=id=>{
    const cert=(window.LEARNEASY_CERTIFICATES||[]).find(item=>item.id===id);if(!cert){window.msg?.('Certificate was not found.');return;}
    const name=window.LEARNEASY_CERTIFICATE_NAME||'LearnEasy learner',label=certificateLabels(cert);
    const W=1600,H=1131,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');
    const sans='Poppins,"Segoe UI","Noto Sans Devanagari",Arial,sans-serif',violet='#c2410c',ink='#2a2420',muted='#726c68';
    const fit=(text,size,weight,max)=>{let px=size;c.font=`${weight} ${px}px ${sans}`;while(c.measureText(text).width>max&&px>24){px-=2;c.font=`${weight} ${px}px ${sans}`;}return px;};
    const center=(text,y,size,weight,color,max=1180,spacing=0)=>{fit(text,size,weight,max);c.fillStyle=color;c.textAlign='center';c.letterSpacing=spacing+'px';c.fillText(text,W/2,y);c.letterSpacing='0px';};
    c.fillStyle='#fff';c.fillRect(0,0,W,H);
    const wash=c.createLinearGradient(0,0,W,H);wash.addColorStop(0,'#fef6f2');wash.addColorStop(.5,'#ffffff');wash.addColorStop(1,'#feefe7');c.fillStyle=wash;c.fillRect(0,0,W,H);
    c.strokeStyle=violet;c.lineWidth=10;c.strokeRect(40,40,W-80,H-80);c.lineWidth=2;c.strokeRect(62,62,W-124,H-124);
    c.fillStyle='rgba(127,0,255,.05)';c.font=`800 560px ${sans}`;c.textAlign='center';c.fillText('LE',W/2,H/2+190);
    c.fillStyle=violet;c.beginPath();c.roundRect(W/2-150,120,64,64,16);c.fill();c.fillStyle='#fff';c.font=`800 40px ${sans}`;c.textAlign='center';c.fillText('L',W/2-118,166);
    c.fillStyle=ink;c.font=`800 44px ${sans}`;c.textAlign='left';c.fillText('LearnEasy',W/2-68,168);
    center('CERTIFICATE OF COMPLETION',290,34,700,violet,1200,8);
    c.fillStyle=violet;c.fillRect(W/2-60,318,120,4);
    center('This certificate is presented to',410,34,500,muted);
    center(name,520,92,800,ink);
    c.fillStyle=violet;c.fillRect(W/2-260,548,520,3);
    center('for successfully completing',630,32,500,muted);
    center(label.title,730,78,800,violet);
    const pill=label.badge;c.font=`700 28px ${sans}`;c.letterSpacing='4px';const pw=c.measureText(pill).width+80;c.letterSpacing='0px';
    c.fillStyle=violet;c.beginPath();c.roundRect(W/2-pw/2,770,pw,60,30);c.fill();center(pill,810,28,700,'#fff',pw,4);
    center(label.line,900,30,500,muted,1300);
    const date=new Date(cert.issuedAt).toLocaleDateString('en',{year:'numeric',month:'long',day:'numeric'});
    c.textAlign='left';c.fillStyle=muted;c.font=`500 26px ${sans}`;c.fillText('Certificate ID',120,1010);c.fillStyle=ink;c.font=`700 30px ${sans}`;c.fillText(cert.id,120,1048);
    c.textAlign='right';c.fillStyle=muted;c.font=`500 26px ${sans}`;c.fillText('Issued',W-120,1010);c.fillStyle=ink;c.font=`700 30px ${sans}`;c.fillText(date,W-120,1048);
    c.fillStyle=violet;c.beginPath();c.arc(W/2,1000,58,0,Math.PI*2);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(W/2,1000,48,0,Math.PI*2);c.stroke();c.fillStyle='#fff';c.font=`800 34px ${sans}`;c.textAlign='center';c.fillText('✓',W/2,1013);
    canvas.toBlob(blob=>{if(!blob){console.error('Could not create the certificate image.');return;}const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=`LearnEasy - ${label.file}.png`.replace(/[\\/:*?"<>|]/g,'');document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),5000);},'image/png');
  };
  function addCertificateStyles(){if(document.querySelector('#learnEasyPrintStyles'))return;const style=document.createElement('style');style.id='learnEasyPrintStyles';style.textContent='@media print{.top,.footer,.a11y,.pagehero,.certificate-actions,.resource-disclaimer{display:none!important}body{background:white!important}body.printing-one-certificate .earned-certificate:not(.print-this){display:none!important}.earned-certificate{display:block!important;page-break-after:always;border:8px double #c2410c!important;box-shadow:none!important;min-height:85vh;margin:2vh!important;padding:50px!important}.earned-certificate *{color:#2a2420!important}.certificate-watermark{display:block!important}}';document.head.append(style);}
  window.refreshPlatformFeatures=async()=>{
    if(!location.hash.includes('/certificates'))return;
    const state=window.LEARNEASY_AUTH?.state;if(!state?.user)return;
    const root=document.querySelector('#earned-certificates');if(!root)return;
    try{const data=await window.LEARNEASY_AUTH.request('/api/certificates');const certificates=data.certificates||[];if(!certificates.length){root.innerHTML='<div class="empty-certificate"><div class="icon">▧</div><h2>Your first certificate is within reach.</h2><p>Finish all lessons in a level — Beginner, Intermediate or Advanced — and its certificate will appear here, ready to download.</p><a class="btn primary" href="#/courses">Explore courses →</a></div>';window.localizePage?.();return;}const name=state.profile?.display_name||state.user.displayName||'LearnEasy learner';window.LEARNEASY_CERTIFICATES=certificates;window.LEARNEASY_CERTIFICATE_NAME=name;const order={course:0,beginner:1,intermediate:2,advanced:3};const sorted=[...certificates].sort((a,b)=>a.courseTitle.localeCompare(b.courseTitle)||order[a.level]-order[b.level]);root.innerHTML=`<p class="certificate-summary">${certificates.length} certificate${certificates.length===1?'':'s'} earned. Finish a level to earn its certificate; finish all three levels for the complete-course certificate.</p>`+sorted.map(cert=>{const label=certificateLabels(cert);return `<article class="earned-certificate ${cert.level==='course'?'is-course':''}"><div class="certificate-watermark">LE</div><div class="certificate-brand"><span class="logo">L</span> LearnEasy</div><span class="tag cert-verified">✓ VERIFIED ${esc(label.badge)}</span><div class="certificate-rule"></div><p class="certificate-overline">CERTIFICATE OF COMPLETION</p><h2>${esc(label.title)}</h2><p>This certificate is presented to</p><h3>${esc(name)}</h3><p>${esc(label.line)}</p><div class="certificate-id">Certificate ID · ${esc(cert.id)}</div><div class="certificate-date">Issued ${new Date(cert.issuedAt).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'})}</div><div class="certificate-actions"><button class="btn primary" onclick="downloadLearnEasyCertificate('${esc(cert.id)}')">Download certificate</button><button class="btn secondary" onclick="printLearnEasyCertificate(this)">Print</button></div></article>`;}).join('');addCertificateStyles();window.localizePage?.();}catch(error){console.error('Could not load learner certificates:',error);}
  };
  const preferenceKey='LEaccessibilityPreferences';
  let preferencesApplied=false;
  let activeRecognition=null;
  function accessibilityPreferences(){try{return JSON.parse(localStorage.getItem(preferenceKey)||'{}');}catch{return {};}}
  function saveAccessibilityPreferences(){
    try{localStorage.setItem(preferenceKey,JSON.stringify({fontSize:document.body.style.fontSize||'',high:document.body.classList.contains('high'),dys:document.body.classList.contains('dys'),dark:document.body.classList.contains('dark'),large:document.body.classList.contains('large-controls')}));}catch{}
  }
  function voiceLanguage(){return localStorage.getItem('LEvoiceLanguage')||window.lang||'en';}
  function voiceText(key){return ({en:{listen:'Voice navigation',stop:'Stop listening',listening:'Listening…',stopped:'Voice navigation stopped.',unsupported:'Voice navigation is not available in this browser.',denied:'Microphone access was blocked. Allow it in your browser settings to use voice navigation.',unknown:'I did not recognize that. Try courses, practice, careers, or dashboard.'},hi:{listen:'आवाज़ से नेविगेशन',stop:'सुनना बंद करें',listening:'सुन रहे हैं…',stopped:'आवाज़ से नेविगेशन बंद है।',unsupported:'इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है।',denied:'माइक्रोफ़ोन की अनुमति नहीं मिली। आवाज़ से नेविगेशन के लिए ब्राउज़र में अनुमति दें।',unknown:'आदेश समझ नहीं आया। कोर्स, अभ्यास, करियर या डैशबोर्ड कहें।'},mr:{listen:'आवाजाद्वारे नेव्हिगेशन',stop:'ऐकणे थांबवा',listening:'ऐकत आहे…',stopped:'आवाजाद्वारे नेव्हिगेशन थांबवले.',unsupported:'या ब्राउझरमध्ये आवाज ओळख उपलब्ध नाही.',denied:'मायक्रोफोनची परवानगी नाकारली. आवाज वापरण्यासाठी ब्राउझरमध्ये परवानगी द्या.',unknown:'आदेश समजला नाही. अभ्यासक्रम, सराव, करिअर किंवा डॅशबोर्ड म्हणा.'}})[voiceLanguage()]?.[key]||({en:{listen:'Voice navigation',stop:'Stop listening',listening:'Listening…',stopped:'Voice navigation stopped.',unsupported:'Voice navigation is not available in this browser.',denied:'Microphone access was blocked. Allow it in your browser settings to use voice navigation.',unknown:'I did not recognize that. Try courses, practice, careers, or dashboard.'}}).en[key];}
  function voiceActionMessage(action){const messages={en:{next:'Opening the next lesson.',run:'Running your code.',courseRequired:'Open a course lesson first, then say “next lesson”.',practiceRequired:'Open coding practice first, then say “run code”.'},hi:{next:'अगला पाठ खोल रहे हैं।',run:'आपका कोड चला रहे हैं।',courseRequired:'पहले कोई कोर्स पाठ खोलें, फिर “अगला पाठ” कहें।',practiceRequired:'पहले कोडिंग अभ्यास खोलें, फिर “कोड चलाओ” कहें।'},mr:{next:'पुढील धडा उघडत आहे.',run:'तुमचा कोड चालवत आहे.',courseRequired:'आधी कोर्समधील धडा उघडा, मग “पुढील धडा” म्हणा.',practiceRequired:'आधी कोडिंग सराव उघडा, मग “कोड चालवा” म्हणा.'}};return messages[voiceLanguage()]?.[action]||messages.en[action];}
  function announceVoiceAction(action){const message=voiceActionMessage(action);window.msg(message);if(window.speechSynthesis&&window.SpeechSynthesisUtterance){const utterance=new window.SpeechSynthesisUtterance(message);utterance.lang={en:'en-IN',hi:'hi-IN',mr:'mr-IN'}[voiceLanguage()];window.speechSynthesis.speak(utterance);}}
  function updateVoiceControl(listening){
    const button=document.querySelector('#leVoiceToggle');if(!button)return;
    const label=button.querySelector('.ap-voice-label');if(label)label.textContent=voiceText(listening?'stop':'listen');else button.textContent=voiceText(listening?'stop':'listen');
    button.setAttribute('aria-pressed',String(listening));
    syncAccessPanel();
    button.setAttribute('aria-label',voiceText(listening?'stop':'listen'));
  }
  // Keeps each switch in the accessibility panel in step with the real page state.
  function syncAccessPanel(){
    const state={high:document.body.classList.contains('high'),dys:document.body.classList.contains('dys'),dark:document.body.classList.contains('dark'),large:document.body.classList.contains('large-controls'),voice:!!activeRecognition};
    document.querySelectorAll('.accessPanel [data-ap]').forEach(el=>{const on=!!state[el.dataset.ap];el.setAttribute('aria-checked',String(on));el.classList.toggle('is-on',on);});
  }
  window.syncAccessPanel=syncAccessPanel;
  document.addEventListener('click',event=>{
    const panel=document.querySelector('.accessPanel.show');
    if(panel&&!event.target.closest('.a11y')&&!event.target.closest('[onclick*="#access"]')){panel.classList.remove('show');document.querySelector('.accessBtn')?.setAttribute('aria-expanded','false');}
    if(event.target.closest('.accessPanel'))setTimeout(syncAccessPanel,0);
  });
  function syncVoiceLanguagePicker(select){
    if(!select)return;
    const labels={en:'EN',hi:'हि',mr:'म'};// short chip text; the open list shows full language names
    const value=select.value||'en';
    const current=document.querySelector('#voice-language-value');
    if(current)current.textContent=labels[value]||labels.en;
    document.querySelectorAll('.voice-language-option').forEach(option=>{
      const selected=option.dataset.value===value;
      option.setAttribute('aria-selected',String(selected));
      option.classList.toggle('selected',selected);
    });
  }
  function closeVoiceLanguagePicker(restoreFocus=false){
    const picker=document.querySelector('.voice-language-picker');
    const trigger=picker?.querySelector('.voice-language-trigger');
    const options=picker?.querySelector('.voice-language-options');
    if(!picker||!trigger||!options)return;
    picker.classList.remove('is-open');options.hidden=true;trigger.setAttribute('aria-expanded','false');
    if(restoreFocus)trigger.focus();
  }
  function openVoiceLanguagePicker(){
    const picker=document.querySelector('.voice-language-picker');
    const trigger=picker?.querySelector('.voice-language-trigger');
    const options=picker?.querySelector('.voice-language-options');
    if(!picker||!trigger||!options)return;
    picker.classList.add('is-open');options.hidden=false;trigger.setAttribute('aria-expanded','true');
    (options.querySelector('[aria-selected="true"]')||options.querySelector('[role="option"]'))?.focus();
  }
  function chooseVoiceLanguage(option){
    const select=document.querySelector('#voice-language');if(!select||!option)return;
    select.value=option.dataset.value;
    select.dispatchEvent(new Event('change',{bubbles:true}));
    syncVoiceLanguagePicker(select);closeVoiceLanguagePicker(true);
  }
  function wireVoiceLanguagePicker(row,select){
    if(row.dataset.voicePickerReady)return;
    row.dataset.voicePickerReady='true';
    select.classList.add('voice-language-native');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
    const label=row.querySelector('label');if(label)label.id='voice-language-label';
    const picker=document.createElement('div');picker.className='voice-language-picker';picker.innerHTML='<button class="voice-language-trigger" id="voice-language-trigger" type="button" role="combobox" aria-labelledby="voice-language-label voice-language-value" aria-haspopup="listbox" aria-controls="voice-language-options" aria-expanded="false"><span id="voice-language-value">English</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button><div class="voice-language-options" id="voice-language-options" role="listbox" aria-labelledby="voice-language-label" hidden><div class="voice-language-option" role="option" tabindex="-1" data-value="en" aria-selected="false"><span class="voice-language-option-mark">EN</span><span>English</span></div><div class="voice-language-option" role="option" tabindex="-1" data-value="hi" aria-selected="false"><span class="voice-language-option-mark">हि</span><span>हिंदी</span></div><div class="voice-language-option" role="option" tabindex="-1" data-value="mr" aria-selected="false"><span class="voice-language-option-mark">म</span><span>मराठी</span></div></div>';
    row.append(picker);
    const trigger=picker.querySelector('.voice-language-trigger'),options=picker.querySelector('.voice-language-options');
    trigger.addEventListener('click',()=>options.hidden?openVoiceLanguagePicker():closeVoiceLanguagePicker());
    trigger.addEventListener('keydown',event=>{
      if(['ArrowDown','ArrowUp','Enter',' '].includes(event.key)){event.preventDefault();if(options.hidden)openVoiceLanguagePicker();else (options.querySelector('[aria-selected="true"]')||options.querySelector('[role="option"]'))?.focus();}
      if(event.key==='Escape')closeVoiceLanguagePicker();
    });
    options.addEventListener('click',event=>{const option=event.target.closest('[role="option"]');if(option)chooseVoiceLanguage(option);});
    options.addEventListener('keydown',event=>{
      const items=[...options.querySelectorAll('[role="option"]')],index=items.indexOf(event.target.closest('[role="option"]'));
      if(event.key==='Escape'){event.preventDefault();closeVoiceLanguagePicker(true);return;}
      if(event.key==='Tab'){closeVoiceLanguagePicker();return;}
      let next=index;if(event.key==='ArrowDown')next=(index+1)%items.length;else if(event.key==='ArrowUp')next=(index-1+items.length)%items.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=items.length-1;else if(event.key==='Enter'||event.key===' '){event.preventDefault();chooseVoiceLanguage(items[index]);return;}else return;
      event.preventDefault();items[next]?.focus();
    });
    document.addEventListener('click',event=>{if(!picker.contains(event.target))closeVoiceLanguagePicker();});
    select.addEventListener('change',()=>{localStorage.setItem('LEvoiceLanguage',select.value);syncVoiceLanguagePicker(select);if(activeRecognition){activeRecognition.stop();activeRecognition=null;updateVoiceControl(false);}saveAccessibilityPreferences();});
    syncVoiceLanguagePicker(select);
  }
  function improveAccessibility(){
    const app=document.querySelector('#app');if(!app)return;
    if(!preferencesApplied){const saved=accessibilityPreferences();if(saved.fontSize)document.body.style.fontSize=saved.fontSize;document.body.classList.toggle('high',!!saved.high);document.body.classList.toggle('dys',!!saved.dys);document.body.classList.toggle('dark',!!saved.dark);document.body.classList.toggle('large-controls',!!saved.large);preferencesApplied=true;}
    if(!app.querySelector('.skip-link')){const skip=document.createElement('a');skip.className='skip-link';skip.href='#main-content';skip.textContent=window.lang==='hi'?'मुख्य सामग्री पर जाएँ':window.lang==='mr'?'मुख्य मजकुराकडे जा':'Skip to main content';app.prepend(skip);}
    let main=app.querySelector('#main-content');if(!main){const header=app.querySelector('.top'),footer=app.querySelector('.footer');if(header&&footer){main=document.createElement('main');main.id='main-content';for(let node=header.nextSibling;node&&node!==footer;){const next=node.nextSibling;main.append(node);node=next;}footer.before(main);}}
    const panel=document.querySelector('.accessPanel');if(!panel)return;
    const largeButton=panel.querySelector('[data-large-controls]');
    if(largeButton&&!largeButton.dataset.wired){largeButton.dataset.wired='true';largeButton.addEventListener('click',()=>{document.body.classList.toggle('large-controls');saveAccessibilityPreferences();syncAccessPanel();});}
    syncAccessPanel();
    const voiceButton=panel.querySelector('button[onclick="voice()"]');if(voiceButton){voiceButton.id='leVoiceToggle';voiceButton.setAttribute('aria-pressed',String(!!activeRecognition));updateVoiceControl(!!activeRecognition);}
    if(!panel.querySelector('#voice-language')){const row=document.createElement('p');row.className='voice-language-row';row.innerHTML='<label>Voice language</label><select id="voice-language" class="select" aria-label="Voice navigation language"><option value="en">English</option><option value="hi">हिंदी</option><option value="mr">मराठी</option></select>';(panel.querySelector('.ap-voice-group')||panel).append(row);const select=row.querySelector('select');select.value=voiceLanguage();wireVoiceLanguagePicker(row,select);}
    const voiceSelect=panel.querySelector('#voice-language');if(voiceSelect&&!localStorage.getItem('LEvoiceLanguage'))voiceSelect.value=window.lang||'en';if(voiceSelect)syncVoiceLanguagePicker(voiceSelect);
    document.documentElement.classList.toggle('reading-font',document.body.classList.contains('dys'));
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('.accessPanel button');if(!button)return;
    if(button.getAttribute('onclick')?.includes("toggle('dys')"))setTimeout(()=>document.documentElement.classList.toggle('reading-font',document.body.classList.contains('dys')),0);
    setTimeout(saveAccessibilityPreferences,0);
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){document.querySelector('.accessPanel')?.classList.remove('show');}});
  // ---- Voice navigation -------------------------------------------------------------------------------------
  // Commands are matched against what was heard in English, Hindi or Marathi (the browser's speech engine may
  // return Latin or Devanagari text whichever language is selected, so every pattern accepts both).
  const SPEECH_LANG={en:'en-IN',hi:'hi-IN',mr:'mr-IN'};
  const COURSE_ALIASES=[
    [/\bhtml\b|एचटीएमएल|एच\s?टी\s?एम\s?एल/,'HTML Foundations'],[/\bcss\b|सीएसएस|सी\s?एस\s?एस/,'CSS & Responsive Design'],
    [/java\s?script|\bjs\b|जावा\s?स्क्रिप्ट|जावास्क्रिप्ट/,'JavaScript Essentials'],[/\bsql\b|एसक्यूएल|एस\s?क्यू\s?एल|एसक्यूल/,'SQL for Everyone'],
    [/\breact\b|रिएक्ट|रिॲक्ट/,'React Essentials'],[/\bnode\b|नोड/,'Node.js Backend Development'],[/express|एक्सप्रेस/,'Express.js API Development'],
    [/mongo|मोंगो|मॉन्गो|मोंगोडीबी/,'MongoDB Essentials'],[/accessible|एक्सेसिबल|सुलभ/,'Accessible Web Design'],[/digital|डिजिटल/,'Digital Skills Starter']
  ];
  const PAGES=[
    [/\bhome\b|होम|मुख्य\s?पृष्ठ|मुखपृष्ठ|मुख्यपृष्ठ/,'/',['Opening home','होम पृष्ठ खोल रहे हैं','मुख्यपृष्ठ उघडत आहे']],
    [/my students?|learners|विद्यार्थी|शिक्षार्थी/,'/teacher?students',['Opening your students','विद्यार्थियों की सूची खोल रहे हैं','विद्यार्थ्यांची यादी उघडत आहे']],
    [/\bactivity\b|recent activity|गतिविधि|हाल की गतिविधि|हालचाल|अलीकडील हालचाल/,'/teacher?activity',['Opening learning activity','सीखने की गतिविधि खोल रहे हैं','अभ्यासाची हालचाल उघडत आहे']],
    [/certificate|प्रमाणपत्र|सर्टिफिकेट/,'/certificates',['Opening your certificates','आपके प्रमाणपत्र खोल रहे हैं','तुमची प्रमाणपत्रे उघडत आहे']],
    [/achievement|उपलब्धि|उपलब्धी/,'/achievements',['Opening achievements','उपलब्धियाँ खोल रहे हैं','उपलब्धी उघडत आहे']],
    [/teacher|educator|शिक्षक/,'/teacher',['Opening the teacher dashboard','शिक्षक डैशबोर्ड खोल रहे हैं','शिक्षक डॅशबोर्ड उघडत आहे']],
    [/dashboard|डैशबोर्ड|डॅशबोर्ड/,'/dashboard',['Opening your dashboard','डैशबोर्ड खोल रहे हैं','डॅशबोर्ड उघडत आहे']],
    [/course|catalog|my learning|मेरा सीखना|माझे शिक्षण|कोर्स|पाठ्यक्रम|अभ्यासक्रम/,'/courses',['Opening courses','कोर्स खोल रहे हैं','अभ्यासक्रम उघडत आहे']],
    [/career|scheme|करियर|करिअर|योजना|नौकरी|नोकरी/,'/careers',['Opening careers and schemes','करियर और योजनाएँ खोल रहे हैं','करिअर आणि योजना उघडत आहे']],
    [/practice|coding|कोडिंग|प्रैक्टिस|अभ्यास|सराव/,'/practice',['Opening coding practice','कोडिंग अभ्यास खोल रहे हैं','कोडिंग सराव उघडत आहे']],
    [/accessibility settings page|accessibility page|सुलभता पृष्ठ|अॅक्सेसिबिलिटी पेज/,'/accessibility',['Opening accessibility settings','सुलभता सेटिंग खोल रहे हैं','सुलभता सेटिंग उघडत आहे']],
    [/\bprivacy\b|गोपनीयता|खाजगीपणा/,'/privacy',['Opening privacy','गोपनीयता पृष्ठ खोल रहे हैं','गोपनीयता पृष्ठ उघडत आहे']],
    [/terms(?: of service)?|सेवा की शर्तें|सेवेच्या अटी/,'/terms',['Opening terms of service','सेवा की शर्तें खोल रहे हैं','सेवेच्या अटी उघडत आहे']],
    [/\babout\b|हमारे बारे|आमच्याबद्दल|आमच्या बद्दल/,'/about',['Opening About Us','हमारे बारे में खोल रहे हैं','आमच्याबद्दल पृष्ठ उघडत आहे']]
  ];
  const VOICE_HELP={
    en:'Try: courses, practice, dashboard, my students, activity, certificates, open React, beginner level, next lesson, run code, click any button or tab by name, choose a filter, search students for Asha, download or print a certificate, bigger text, dark mode, switch to Hindi, read this page, scroll down, go back, stop listening.',
    hi:'कहें: कोर्स, अभ्यास, डैशबोर्ड, मेरे विद्यार्थी, गतिविधि, प्रमाणपत्र, रिएक्ट खोलो, शुरुआती स्तर, अगला पाठ, कोड चलाओ, किसी बटन या टैब का नाम लेकर क्लिक करें, फ़िल्टर चुनें, विद्यार्थी खोजें आशा, प्रमाणपत्र डाउनलोड या प्रिंट करें, बड़ा टेक्स्ट, डार्क मोड, मराठी में बदलो, पेज पढ़ो, नीचे स्क्रॉल, पीछे जाओ, सुनना बंद करो।',
    mr:'म्हणा: अभ्यासक्रम, सराव, डॅशबोर्ड, माझे विद्यार्थी, हालचाल, प्रमाणपत्रे, रिॲक्ट उघडा, नवशिक्या स्तर, पुढील धडा, कोड चालवा, बटण किंवा टॅबचे नाव घेऊन क्लिक करा, फिल्टर निवडा, विद्यार्थ्यांना शोधा आशा, प्रमाणपत्र डाउनलोड किंवा प्रिंट करा, मोठा मजकूर, डार्क मोड, हिंदीत बदला, पान वाचा, खाली स्क्रोल, मागे जा, ऐकणे थांबवा.'
  };
  function speak(text,code){
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance||!text)return;
    const u=new window.SpeechSynthesisUtterance(text);u.lang=SPEECH_LANG[code||voiceLanguage()]||'en-IN';window.speechSynthesis.cancel();window.speechSynthesis.speak(u);
  }
  function reply(parts){const code=voiceLanguage(),text=Array.isArray(parts)?parts[{en:0,hi:1,mr:2}[code]??0]:parts;window.msg(text);speak(text,code);}
  const onPage=name=>(window.routeParts?.().path||'').startsWith(name);
  function clickIf(selector){const el=document.querySelector(selector);if(el&&!el.disabled){el.click();return true;}return false;}
  function voiceControlLabel(element){return [element.getAttribute?.('aria-label'),element.getAttribute?.('title'),element.innerText,element.textContent,element.value].filter(Boolean).join(' ').replace(/\s+/g,' ').trim().toLowerCase();}
  function activateNamedControl(label){
    const wanted=label.replace(/[^\p{L}\p{N}]+/gu,' ').trim();if(!wanted)return false;
    const controls=[...document.querySelectorAll('button,a,[role="button"],[role="tab"],input[type="button"],input[type="submit"]')].filter(element=>!element.disabled&&!element.hidden);
    const match=controls.find(element=>voiceControlLabel(element).replace(/[^\p{L}\p{N}]+/gu,' ').trim()===wanted)||controls.find(element=>voiceControlLabel(element).replace(/[^\p{L}\p{N}]+/gu,' ').includes(wanted));
    if(match){match.click();return true;}
    const optionName=label.replace(/^(?:select|choose)\s+/i,'').toLowerCase();
    for(const select of document.querySelectorAll('select')){const option=[...select.options].find(item=>item.textContent.trim().toLowerCase()===optionName||item.textContent.trim().toLowerCase().includes(optionName));if(option){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));return true;}}
    return false;
  }
  function runVoiceSearch(phrase){
    const studentSearch=phrase.match(/^(?:students?|learners?)\s+(?:for\s+)?(.+)$/i);
    if(studentSearch&&onPage('teacher')){const input=document.querySelector('#teacherLearnersSearch, input[aria-label="Search learners"]');if(input){input.value=studentSearch[1];input.dispatchEvent(new Event('input',{bubbles:true}));window.filterDashboardLearners?.(studentSearch[1]);return true;}}
    const cleaned=phrase.replace(/^(?:courses?|classes?)\s+(?:for\s+)?/i,'').trim();
    location.hash='#/courses';setTimeout(()=>{const box=document.querySelector('.cl-search input');if(box){box.value=cleaned;window.setCourseSearch?.(cleaned);}},600);return true;
  }
  function voiceCommands(said){
    const s=said.toLowerCase().trim(),is=re=>re.test(s);
    // control
    if(is(/stop listening|stop voice|सुनना बंद|ऐकणे थांबव|ऐकणं थांबव/))return 'stop';
    if(is(/\bhelp\b|what can i say|मदद|सहायता|मदत/)){window.msg(VOICE_HELP[voiceLanguage()]||VOICE_HELP.en);return true;}
    // interface language
    const lang=is(/(?:switch|change|use|set).{0,12}\bhindi\b|हिंदी\s?(?:में|मे)\s?(?:बदल|करो|चला)|हिंदीत\s?(?:बदल|वापर)|^hindi$|^हिंदी$/)?'hi':is(/(?:switch|change|use|set).{0,12}\bmarathi\b|मराठी\s?(?:में|मे)\s?(?:बदल|करो)|मराठीत\s?(?:बदल|वापर)|^marathi$|^मराठी$/)?'mr':is(/(?:switch|change|use|set).{0,12}\benglish\b|अंग्रेज़ी\s?(?:में)\s?(?:बदल|करो)|इंग्रजीत\s?(?:बदल|वापर)|^english$/)?'en':null;
    if(lang){window.setLanguage?.(lang);reply({en:['Language changed to English','भाषा अंग्रेज़ी हो गई','भाषा इंग्रजी केली'],hi:['Language changed to Hindi','भाषा हिंदी हो गई','भाषा हिंदी केली'],mr:['Language changed to Marathi','भाषा मराठी हो गई','भाषा मराठी केली']}[lang]);return true;}
    // reading / scrolling / history
    if(is(/stop reading|चुप|पढ़ना बंद|वाचन थांबव/)){window.speechSynthesis?.cancel();return true;}
    if(is(/read (?:this )?(?:page|lesson)|read aloud|पेज पढ़|पन्ना पढ़|पान वाचा|पृष्ठ वाचा|पढ़कर सुनाओ/)){const text=(document.querySelector('#main-content')?.innerText||'').replace(/\s+/g,' ').slice(0,1200);speak(text);return true;}
    if(is(/scroll down|नीचे|खाली/)){window.scrollBy({top:window.innerHeight*.8,behavior:'smooth'});return true;}
    if(is(/scroll up|ऊपर स्क्रोल|वर स्क्रोल/)){window.scrollBy({top:-window.innerHeight*.8,behavior:'smooth'});return true;}
    if(is(/(?:top of (?:the )?page)|go to top|पेज के ऊपर|सबसे ऊपर|पानाच्या वर|सर्वात वर/)){window.scrollTo({top:0,behavior:'smooth'});return true;}
    if(is(/go back|\bback\b|पीछे|वापस|मागे/)){history.back();reply(['Going back','पीछे जा रहे हैं','मागे जात आहे']);return true;}
    // lessons
    if(is(/next\s+lesson|अगला\s+(?:पाठ|सबक|lesson)|अगली\s+(?:पाठ|lesson)|पुढील\s+(?:धडा|पाठ)|पुढचा\s+(?:धडा|पाठ)/)){
      if(onPage('course/')&&typeof window.nextCurriculumUnit==='function'){window.nextCurriculumUnit();announceVoiceAction('next');}else window.msg(voiceActionMessage('courseRequired'));return true;}
    if(is(/previous lesson|last lesson|पिछला\s+(?:पाठ|सबक)|पिछले\s+पाठ|मागील\s+(?:धडा|पाठ)|मागचा\s+(?:धडा|पाठ)/)){
      if(onPage('course/')&&typeof window.previousCurriculumUnit==='function'){window.previousCurriculumUnit();reply(['Opening the previous lesson','पिछला पाठ खोल रहे हैं','मागील धडा उघडत आहे']);}else window.msg(voiceActionMessage('courseRequired'));return true;}
    if(is(/(?:mark|complete|finish).{0,14}(?:lesson|complete|done)|lesson complete|पाठ\s+पूरा|पाठ\s+पूर्ण|धडा\s+पूर्ण/)){
      if(onPage('course/')&&clickIf('.lesson-layout .complete-course-unit'))reply(['Marking the lesson complete','पाठ पूरा कर रहे हैं','धडा पूर्ण करत आहे']);else window.msg(voiceActionMessage('courseRequired'));return true;}
    const level=is(/beginner|शुरुआती|शुरुवाती|सुरुवातीचा|नवशिक्या|बिगिनर/)?0:is(/intermediate|मध्यम|इंटरमीडिएट|मध्यवर्ती/)?1:is(/advanced|उन्नत|प्रगत|एडवांस/)?2:null;
    if(level!==null&&onPage('course/')&&typeof window.setCurriculumLevel==='function'){window.setCurriculumLevel(level);reply([['Beginner','Intermediate','Advanced'][level]+' level','स्तर: '+['शुरुआती','मध्यम','उन्नत'][level],'स्तर: '+['सुरुवातीचा','मध्यम','प्रगत'][level]]);return true;}
    // practice studio
    if(is(/\brun\s+(?:the\s+)?(?:code|query)\b|\bexecute\s+(?:the\s+)?(?:code|query)\b|कोड\s+(?:चलाओ|चलाएं|चलाइए|चालवा|चालू\s+करा)|(?:क्वेरी|query)\s+(?:चलाएं|चलाओ|चालवा)/)){
      const runButton=document.querySelector('#practice-run');
      if(runButton){runButton.click();announceVoiceAction('run');}
      else if(document.querySelector('#code')&&typeof window.runCode==='function'){window.runCode();announceVoiceAction('run');}
      else window.msg(voiceActionMessage('practiceRequired'));return true;}
    if(is(/reset (?:the )?code|रीसेट|पुन्हा सुरू/)&&clickIf('#practice-reset')){reply(['Code reset','कोड रीसेट हो गया','कोड रीसेट केला']);return true;}
    if(onPage('practice')&&!is(/course|कोर्स|अभ्यासक्रम/)){
      const mode=is(/\bhtml\b|एचटीएमएल/)?'html':is(/\bcss\b|सीएसएस/)?'css':is(/java\s?script|\bjs\b|जावा\s?स्क्रिप्ट|जावास्क्रिप्ट/)?'js':is(/\bsql\b|एसक्यूएल/)?'sql':null;
      if(mode&&clickIf(`.practice-tab[data-mode="${mode}"]`)){reply(['Switched to '+mode.toUpperCase(),mode.toUpperCase()+' खोला','खोलले '+mode.toUpperCase()]);return true;}
    }
    // accessibility controls
    if(is(/(?:bigger|larger|increase|zoom in).{0,10}(?:text|font)|text bigger|बड़ा\s+(?:टेक्स्ट|अक्षर|फ़ॉन्ट)|मोठा\s+(?:मजकूर|अक्षर|टेक्स्ट)/)){window.font?.(1);return true;}
    if(is(/(?:smaller|decrease|zoom out).{0,10}(?:text|font)|text smaller|छोटा\s+(?:टेक्स्ट|अक्षर|फ़ॉन्ट)|लहान\s+(?:मजकूर|अक्षर|टेक्स्ट)/)){window.font?.(-1);return true;}
    if(is(/high contrast|हाई कॉन्ट्रास्ट|उच्च कॉन्ट्रास्ट|कॉन्ट्रास्ट/)){document.body.classList.toggle('high');saveAccessibilityPreferences();reply(['High contrast toggled','हाई कॉन्ट्रास्ट बदला','हाय कॉन्ट्रास्ट बदलला']);return true;}
    if(is(/dark mode|light mode|\bdark\b|डार्क|गडद|अंधेरा/)){document.body.classList.toggle('dark');saveAccessibilityPreferences();reply(['Theme changed','थीम बदली','थीम बदलली']);return true;}
    if(is(/reading font|dyslexi|रीडिंग फ़ॉन्ट|वाचन फॉन्ट/)){document.body.classList.toggle('dys');document.documentElement.classList.toggle('reading-font',document.body.classList.contains('dys'));saveAccessibilityPreferences();return true;}
    if(is(/accessibility page|सुलभता पृष्ठ|अॅक्सेसिबिलिटी पेज/)){location.hash='#/accessibility';return true;}
    if(is(/accessibility|एक्सेसिबिलिटी|सुगम्यता/)&&!is(/accessible web|एक्सेसिबल वेब/)){document.querySelector('#access')?.classList.add('show');return true;}
    // account
    if(is(/log\s?out|sign\s?out|लॉग\s?आउट|साइन\s?आउट/)){window.signOut?.();reply(['Signing out','साइन आउट कर रहे हैं','साइन आउट करत आहे']);return 'stop';}
    if(is(/log\s?in|sign\s?in|लॉग\s?इन|साइन\s?इन/)){location.hash='#/login';return true;}
    // Any visible button, link, tab, or dropdown option can be activated by its spoken label.
    const controlAction=s.match(/^(?:click|press|activate|choose|select|download|print)\s+(?:the\s+)?(.+)$/i);
    if(controlAction){if(activateNamedControl(controlAction[1]))return true;window.msg(`I could not find ${controlAction[1]} on this page.`);return true;}
    // search
    const search=s.match(/(?:search(?:\s+for)?|find)\s+(.+)|(.+?)\s*(?:खोजो|खोजें|शोधा)$/);
    if(search){const term=(search[1]||search[2]||'').trim();if(term){runVoiceSearch(term);reply(['Searching for '+term,term+' के लिए खोज रहे हैं',term+' साठी शोधत आहे']);return true;}}
    // open a course by name
    const course=COURSE_ALIASES.find(([re])=>re.test(s));
    if(course){location.hash='#/course/'+encodeURIComponent(course[1]);reply(['Opening '+course[1],course[1]+' खोल रहे हैं',course[1]+' उघडत आहे']);return true;}
    // pages
    const page=PAGES.find(([re])=>re.test(s));
    if(page){const destination=page[1]==='/dashboard'&&window.LEARNEASY_AUTH?.state?.profile?.role==='teacher'?'/teacher':page[1];location.hash='#'+destination;reply(page[2]);return true;}
    return false;
  }
  window.LEARNEASY_VOICE_COMMAND=voiceCommands;
  window.voice=function(){
    if(activeRecognition){const old=activeRecognition;activeRecognition=null;old.stop();updateVoiceControl(false);window.msg(voiceText('stopped'));return;}
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Speech){window.msg(voiceText('unsupported'));return;}
    const language=voiceLanguage(),recognition=new Speech();activeRecognition=recognition;
    recognition.lang=SPEECH_LANG[language];recognition.interimResults=false;recognition.maxAlternatives=3;recognition.continuous=true;
    const halt=message=>{if(activeRecognition===recognition)activeRecognition=null;updateVoiceControl(false);if(message)window.msg(message);};
    recognition.onresult=event=>{
      for(let i=event.resultIndex;i<event.results.length;i++){
        if(!event.results[i].isFinal)continue;
        let handled=false,stop=false,heard='';
        for(let a=0;a<event.results[i].length&&!handled;a++){heard=event.results[i][a].transcript;const outcome=voiceCommands(heard);if(outcome==='stop'){stop=true;handled=true;}else handled=!!outcome;}
        if(stop){halt(voiceText('stopped'));try{recognition.stop();}catch{}return;}
        if(!handled)window.msg(`${voiceText('unknown')} (“${heard.trim()}”)`);
      }
    };
    recognition.onerror=event=>{
      if(event.error==='no-speech'||event.error==='aborted')return; // keep listening; onend restarts
      halt(event.error==='not-allowed'||event.error==='service-not-allowed'?voiceText('denied'):voiceText('unsupported'));
    };
    // Browsers end a session after a pause; restart so the learner can keep talking until they press stop.
    recognition.onend=()=>{if(activeRecognition!==recognition)return;try{recognition.start();}catch{halt();}};
    try{recognition.start();updateVoiceControl(true);window.msg(voiceText('listening'));}catch{halt(voiceText('unsupported'));}
  };
  document.addEventListener('change',event=>{if(event.target.matches('select[aria-label="Language"]')){if(window.applyLearnEasyLanguage)window.applyLearnEasyLanguage(event.target.value);else{localStorage.setItem('LElanguage',event.target.value);window.lang=event.target.value;document.documentElement.lang=event.target.value;window.localizePage?.()}const voiceSelect=document.querySelector('#voice-language');if(voiceSelect&&!localStorage.getItem('LEvoiceLanguage')){voiceSelect.value=event.target.value;syncVoiceLanguagePicker(voiceSelect);}}});
  if(localStorage.getItem('LElanguage'))window.lang=localStorage.getItem('LElanguage');
  const earlierRender=window.render;window.render=function(){earlierRender();improveAccessibility();window.localizePage?.();window.refreshPlatformFeatures();};
  window.addEventListener('hashchange',()=>setTimeout(()=>{improveAccessibility();window.localizePage?.();window.renderPracticeStudio?.();window.refreshPlatformFeatures();},0));
  setTimeout(()=>{if(localStorage.getItem('LElanguage'))window.render();improveAccessibility();window.localizePage?.();window.renderPracticeStudio?.();window.refreshPlatformFeatures();},0);
})();
