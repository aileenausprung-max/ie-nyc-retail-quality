function renderB(c){
  const{a,b,ch,K,hasPrev,pa,pb,pn,pr}=c,reg=c.focus,L=b-a+1,pnm=hasPrev?pname(pa,pb):"";
  const pk=(m1,m2,rg,chn)=>agg(ROWS.filter(r=>r.r===(rg||reg)&&r.m>=m1&&r.m<=m2&&(ch==="All"||r.c===ch)&&(chn==null||r.c===chn)));
  $("bReg").innerHTML=REGIONS.map(g=>`<button type="button" data-v="${g}" aria-pressed="${g===reg}" class="${g===reg?"on":""}">${g}</button>`).join("");
  $("bK").innerHTML=KPI.map(q=>`<button type="button" data-v="${q.k}" aria-pressed="${q.k===K.k}" class="${q.k===K.k?"on":""}">${q.l}</button>`).join("");
  $("bReg").querySelectorAll("button").forEach(x=>x.onclick=()=>{S.ar=x.dataset.v;S.m=null;render()});
  $("bK").querySelectorAll("button").forEach(x=>x.onclick=()=>{S.k=x.dataset.v;render()});
  $("back").hidden=true;
  const T=pk(a,b),P=hasPrev?pk(pa,pb):null,cmp=hasPrev&&P.fu>0&&T.fu>0;
  const pa2=pa-L,pb2=pa-1,has2=hasPrev&&pa2>=1,P2=has2?pk(pa2,pb2):null,pnm2=has2?pname(pa2,pb2):"";
  const d=days(a,b),dp=hasPrev?days(pa,pb):null,d2=has2?days(pa2,pb2):null;
  // headline
  if(T.o===0){$("headline").innerHTML=`<em>${reg}</em> has no orders in this selection.`;$("insight").innerHTML=`There are no ${ch==="All"?"":ch+" "}orders for ${reg} in ${pr}. Pick another region, period or channel.`}
  else if(!cmp){$("headline").innerHTML=`<em>${reg}</em>: monthly pattern, ${MN(1)}–${MN(LAST_M)} 2026.`;
    $("insight").innerHTML=hasPrev?`${reg} had no completed orders in ${pnm}, so the change cannot be split. The chart still shows every month.`:`${pn} is the first period in the data (it starts 1 Jan 2026), so there is no earlier period to compare with. Pick Q2, Q3 or a later month to test what is behind a change.`}
  else{const dF=T.fu-P.fu,dA=(T.aov-P.aov)/P.aov;
    $("headline").innerHTML=dF===0?`<em>${reg}</em> had the same number of completed orders in ${pn} as in ${pnm}.`:`<em>${reg}</em> had ${Math.abs(dF)} ${dF<0?"fewer":"more"} completed orders in ${pn} than in ${pnm}${Math.abs(dA)<.05?", while the average order barely changed.":`, and the average order ${dA<0?"fell":"rose"} ${Math.abs(dA*100).toFixed(1)}%.`}`;
    $("insight").innerHTML=`Net revenue ${usd(P.nr)} → <b>${usd(T.nr)}</b> (${sPct((T.nr-P.nr)/P.nr)}).`}
  // ---- chart
  const ms=[];for(let m=1;m<=LAST_M;m++)ms.push(m);
  const mv=ms.map(m=>pk(m,m)),others=REGIONS.filter(g=>g!==reg);
  const ov=ms.map(m=>{if(K.k!=="nr")return agg(ROWS.filter(r=>r.m===m&&r.r!==reg&&(ch==="All"||r.c===ch)))[K.k];const v=others.map(g=>pk(m,m,g).nr).filter(x=>x!=null);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null});
  const fv=mv.map(x=>x[K.k]);
  $("bTitle").textContent=`${reg}: ${K.l.toLowerCase()} per month, ${MN(1)}–${MN(LAST_M)} 2026`;
  $("bHint").textContent=`${pn} highlighted${hasPrev?`, ${pnm} outlined`:""} · number of orders under each month · click a bar or a month to select it`;
  drawB(ms,fv,ov,mv,K,a,b,hasPrev?pa:0,hasPrev?pb:-1,reg);
  $("bLg").innerHTML=`<span><i style="background:var(--gold)"></i>${pn} (selected period)</span>${hasPrev?`<span><i style="background:transparent;border:1.5px solid var(--slate2)"></i>${pnm} (comparison)</span>`:""}<span><i style="background:var(--slate)"></i>Other months</span><span><i class="ln"></i>${K.k==="nr"?"Other regions (average)":"Other regions (combined)"}</span><span>Sep = 1–27 Sep</span>`;
  $("bMon").innerHTML=ms.map(m=>`<button type="button" data-m="${m}" aria-pressed="${S.m===m}" class="${S.m===m?"on":""}">${MN(m)}</button>`).join("");
  $("bMon").querySelectorAll("button").forEach(x=>x.onclick=()=>{const m=+x.dataset.m;S.m=S.m===m?null:m;render()});
  const cell=v=>v==null?"No orders":K.f(v);
  $("bTbl").innerHTML=`<table><caption>${reg}, ${ch==="All"?"all channels":ch+" channel"}</caption><thead><tr><th scope="col">Month</th><th scope="col">${K.l}</th><th scope="col">Orders</th><th scope="col">${K.k==="nr"?"Other regions (average)":"Other regions (combined)"}</th></tr></thead><tbody>${ms.map((m,i)=>`<tr><td>${MN(m)} 2026${m===9?" (1–27 Sep)":""}</td><td>${cell(fv[i])}</td><td>${mv[i].o}</td><td>${cell(ov[i])}</td></tr>`).join("")}</tbody></table>`;
  $("bSvg").setAttribute("aria-label",`${K.l} per month for ${reg}, January to September 2026. `+ms.map((m,i)=>`${MN(m)}: ${cell(fv[i])}, ${mv[i].o} orders`).join("; ")+".");
  // ---- selected month
  if(S.m){const x=mv[S.m-1];
    $("bSel").innerHTML=`<div class="ch"><div><h2>Selected: ${MN(S.m)} 2026${S.m===9?" (1–27 Sep)":""}</h2><p class="hint">${reg} · ${ch==="All"?"all channels":ch+" channel"}</p></div><button type="button" class="back" id="bClear" style="margin-top:0">Clear selection</button></div>
    <div class="sgrid"><div class="sbox"><div class="l">Orders placed</div><div class="v">${x.o}</div><div class="d">${x.fu} completed · ${x.can} cancelled</div></div>
    <div class="sbox"><div class="l">Net revenue</div><div class="v">${x.o?usd(x.nr):"–"}</div><div class="d">${x.o?"":"No orders"}</div></div>
    <div class="sbox"><div class="l">Avg order value</div><div class="v">${x.aov==null?"–":usd(x.aov)}</div><div class="d">${x.fu} completed orders</div></div>
    <div class="sbox"><div class="l">Cancellation</div><div class="v">${x.cancel==null?"–":pct(x.cancel)}</div><div class="d">${x.can} of ${x.o} orders</div></div></div>
    <div class="detail"><span class="dis" aria-disabled="true">Open these ${x.o} orders in Order detail</span><span class="hint" style="margin:0">Order detail is Level 3 (next block). The selected month is saved in the link.</span></div>`;
    $("bClear").onclick=()=>{S.m=null;render()}}
  else $("bSel").innerHTML=`<h2>No month selected</h2><p class="hint">Select a month in the chart to see its orders, completed and cancelled counts, and to prepare its order list for the detail layer (Level 3).</p>`;
  // ---- what changed
  const cols=[...(has2?[[pnm2,P2,d2]]:[]),...(hasPrev?[[pnm,P,dp]]:[]),[pn,T,d]];
  $("bDecT").textContent=cmp?`What changed: ${pn} vs ${pnm}`:"Population and time context";
  $("bDecH").textContent=`${reg} · ${ch==="All"?"all channels":ch+" channel"} · net revenue = completed orders × average order value · same definitions as the overview`;
  const rows=[["Days with data",(x,dd)=>dd.c+(dd.c<dd.t?` of ${dd.t}`:""),cmp?(d.c===dp.c?"same":`${d.c>dp.c?"+":"−"}${Math.abs(d.c-dp.c)}`):""],
    ["Orders placed",x=>x.o,cmp?sPct((T.o-P.o)/P.o):""],
    ["Cancelled",x=>`${x.can} (${pct(x.cancel)})`,cmp?(T.can===P.can?"same":`${T.can>P.can?"+":"−"}${Math.abs(T.can-P.can)}`):""],
    ["Completed orders",x=>x.fu,cmp?sPct((T.fu-P.fu)/P.fu):""],
    ["Completed orders per day",(x,dd)=>(x.fu/dd.c).toFixed(2),cmp?sPct((T.fu/d.c-P.fu/dp.c)/(P.fu/dp.c)):""],
    ["Avg order value",x=>x.aov==null?"–":usd(x.aov),cmp?sPct((T.aov-P.aov)/P.aov):""],
    ["Net revenue",x=>x.o?usd(x.nr):"–",cmp?sPct((T.nr-P.nr)/P.nr):""]];
  $("bPop").innerHTML=`<thead><tr><th scope="col"></th>${cols.map(([n],i)=>`<th scope="col"${i===cols.length-1?' style="color:var(--gold2)"':""}>${n}</th>`).join("")}${cmp?`<th scope="col">${pn} vs ${pnm}</th>`:""}</tr></thead><tbody>${rows.map(([l,f,cv],i)=>`<tr style="cursor:default"><th scope="row">${l}</th>${cols.map(([,x,dd])=>`<td${i===6?' style="color:var(--ink);font-weight:600"':""}>${x&&x.o?f(x,dd):"–"}</td>`).join("")}${cmp?`<td>${cv}</td>`:""}</tr>`).join("")}</tbody>`;
  let vP=0,vC=0,vS=0,tot=0;
  if(cmp){const A0=P.aov;vP=(T.o-P.o)*A0;vC=-(T.can-P.can)*A0;vS=T.fu*(T.aov-P.aov);tot=T.nr-P.nr;
    const parts=[[`${T.o<P.o?"Fewer":"More"} orders placed (${P.o} → ${T.o})`,vP],[`${T.can>P.can?"More":"Fewer"} cancellations (${P.can} → ${T.can})`,vC],[`${T.aov<P.aov?"Smaller":"Larger"} average order (${usd(P.aov)} → ${usd(T.aov)})`,vS]];
    const mx=Math.max(...parts.map(x=>Math.abs(x[1])))||1;
    $("bDec").innerHTML=`<div class="lbl" style="font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-top:22px">Where the ${sUsd(tot)} change in net revenue comes from</div><div class="dec">${parts.map(([l,v])=>`<span class="nm">${l}</span><span class="v ${Math.round(Math.abs(v))===0?"":v<0?"neg":"pos"}">${Math.round(Math.abs(v))===0?"$0":sUsd(v)}</span><span class="bcell"><span class="dv" aria-hidden="true"><span class="h l"><i style="width:${v<0?(Math.abs(v)/mx*100).toFixed(1):0}%"></i></span><span class="h r"><i style="width:${v>0?(Math.abs(v)/mx*100).toFixed(1):0}%"></i></span></span></span><span class="s">${tot?sInt(Math.round(v/tot*100))+"%":"–"}</span>`).join("")}<span class="sep"></span><span class="nm t">Total change</span><span class="v t ${tot<0?"neg":"pos"}">${sUsd(tot)}</span><span class="bcell t"></span><span class="s t">100%</span></div>`;
    const ok=Math.abs(vP+vC+vS-tot)<.01;
    $("bRecon").textContent=`${ok?"✓":"⚠"} Check: ${sUsd(vP)} ${vC<0?"−":"+"} $${Math.abs(Math.round(vC)).toLocaleString("en-US")} ${vS<0?"−":"+"} $${Math.abs(Math.round(vS)).toLocaleString("en-US")} = ${sUsd(vP+vC+vS)}, the same as the change in net revenue (${usd2(P.nr)} → ${usd2(T.nr)}). Method: order effects are valued at the ${pnm} average order (${usd2(P.aov)}); the order-size effect uses the ${pn} completed orders.`;
  }else{$("bDec").innerHTML="";$("bRecon").textContent=""}
  // ---- annotation
  const ann=[];
  if(cmp&&Math.round(tot)!==0){
    const vol=vP+vC,vsh=vol/tot,ssh=vS/tot,word=tot<0?"drop":"rise";
    const hyp=vsh>=.6?`The ${word} comes mainly from <b>how many orders were completed</b>, not from order size.`:ssh>=.6?`The ${word} comes mainly from <b>order size</b>, not from the number of orders.`:`The ${word} comes from <b>both</b> fewer/more completed orders and a change in order size.`;
    ann.push(["o","Observed",`Completed orders ${P.fu} → ${T.fu} (${sPct((T.fu-P.fu)/P.fu)}); average order ${usd(P.aov)} → ${usd(T.aov)} (${sPct((T.aov-P.aov)/P.aov)}); cancellations ${P.can} of ${P.o} → ${T.can} of ${T.o}. Of the ${sUsd(tot)}, ${sInt(Math.round(vsh*100))}% is linked to the number of completed orders and ${sInt(Math.round(ssh*100))}% to order size.`]);
    ann.push(["h","Possible explanation",hyp+` This is an association in the data, not a proven cause.`]);
    const ag=[];
    if(ch==="All"){const cs=CHANNELS.map(cn=>{const p=pk(pa,pb,reg,cn),t=pk(a,b,reg,cn);if(!p.fu||!t.fu)return null;return{cn,p,t,vol:(t.fu-p.fu)*p.aov,sz:t.fu*(t.aov-p.aov),ch:t.nr-p.nr}}).filter(Boolean);
      const key=vsh>=.6?"sz":"vol",cand=cs.filter(x=>Math.sign(x[key])===Math.sign(tot)).sort((x,y)=>Math.abs(y[key])-Math.abs(x[key]))[0];
      if(cand&&Math.abs(cand[key])>=.1*Math.abs(tot))ag.push(key==="sz"?`In <b>${cand.cn}</b>, the average order ${cand.t.aov<cand.p.aov?"fell":"rose"} from ${usd(cand.p.aov)} to ${usd(cand.t.aov)} (${sPct((cand.t.aov-cand.p.aov)/cand.p.aov)}), which is ${sUsd(cand.sz)} of ${cand.cn}'s ${sUsd(cand.ch)}. So order size does matter in part of the business.`:`In <b>${cand.cn}</b>, ${Math.abs(cand.t.fu-cand.p.fu)} ${cand.t.fu<cand.p.fu?"fewer":"more"} completed orders account for ${sUsd(cand.vol)} of ${cand.cn}'s ${sUsd(cand.ch)}.`);
      const opp=cs.filter(x=>Math.sign(x.ch)===-Math.sign(tot)&&Math.abs(x.ch)>=.1*Math.abs(tot)).sort((x,y)=>Math.abs(y.ch)-Math.abs(x.ch))[0];
      if(opp)ag.push(`<b>${opp.cn}</b> moved the other way (${sUsd(opp.ch)}), and mostly through ${Math.abs(opp.sz)>Math.abs(opp.vol)?`${opp.t.aov>opp.p.aov?"larger":"smaller"} orders (${usd(opp.p.aov)} → ${usd(opp.t.aov)})`:`${opp.t.fu>opp.p.fu?"more":"fewer"} completed orders (${opp.p.fu} → ${opp.t.fu})`}, so the pattern is not the same in every channel.`)}
    if(has2&&P2.o){const c2=(T.nr-P2.nr)/P2.nr;ag.push(P.nr>P2.nr&&P.nr>T.nr?`${pnm} was higher than both ${pnm2} and ${pn}. Compared with ${pnm2} instead, the change is ${sPct(c2)} (${P2.fu} → ${T.fu} completed orders), so part of the ${word} is a return from an unusually strong ${pnm}.`:`Compared with ${pnm2} instead of ${pnm}, the change is ${sPct(c2)} (${P2.fu} → ${T.fu} completed orders).`)}
    if(T.can>P.can&&T.fu<P.fu)ag.push(`Cancellations rose from ${P.can} to ${T.can}: ${T.can-P.can} of the ${P.fu-T.fu} fewer completed orders are cancellations, not orders that were never placed. Cancellations could have other causes (stock, delivery), so they are a possible confounder.`);
    if(T.fu<30||P.fu<30)ag.push(`Small numbers: ${P.fu} and ${T.fu} completed orders. A handful of orders moves these results.`);
    if(d.c!==dp.c)ag.push(`Time coverage differs: ${dp.c} days in ${pnm} vs ${d.c} in ${pn}. Per day, completed orders changed ${sPct((T.fu/d.c-P.fu/dp.c)/(P.fu/dp.c))} instead of ${sPct((T.fu-P.fu)/P.fu)}, so the result holds after adjusting for days.`);
    ann.push(["x","Evidence against / limits",`<ul>${ag.map(x=>`<li>${x}</li>`).join("")}</ul>`]);
    ann.push(["n","Next evidence needed",`Whether fewer customers ordered or the same customers ordered less often (answered in “Who is ordering?”), the reasons for the ${T.can} cancelled orders, and data on prices, marketing or stock (not in the current data).`]);
  }else ann.push(["o","Observed",cmp?`Net revenue did not change between ${pnm} and ${pn}, so there is nothing to explain.`:`There is no comparison period for ${pn}, so no explanation can be tested. Pick Q2, Q3 or a later month.`]);
  $("bAnn").innerHTML=ann.map(([c,l,x])=>`<div class="row"><span class="tg ${c}">${l}</span><div>${x}</div></div>`).join("");
  // per-channel comparison
  if(cmp&&ch==="All"){const cs=CHANNELS.map(cn=>({cn,p:pk(pa,pb,reg,cn),t:pk(a,b,reg,cn)}));
    $("bCh").innerHTML=`<caption>The comparison that could contradict it: the same split for each channel (${reg}, ${pn} vs ${pnm})</caption><thead><tr><th scope="col">Channel</th><th scope="col">Completed orders</th><th scope="col">Avg order value</th><th scope="col">Effect of order count</th><th scope="col">Effect of order size</th><th scope="col">Net revenue change</th></tr></thead><tbody>${cs.map(({cn,p,t})=>{if(!p.fu||!t.fu)return`<tr style="cursor:default"><th scope="row">${cn}</th><td>${p.fu} → ${t.fu}</td><td colspan="4" class="mut">Not enough completed orders to split</td></tr>`;const vol=(t.fu-p.fu)*p.aov,sz=t.fu*(t.aov-p.aov),dd=t.nr-p.nr;return`<tr style="cursor:default"><th scope="row">${cn}${t.fu<10||p.fu<10?`<span class="smt">fewer than 10 completed orders</span>`:""}</th><td>${p.fu} → ${t.fu}</td><td>${usd(p.aov)} → ${usd(t.aov)}</td><td class="${vol<0?"neg":vol>0?"pos":""}">${sUsd(vol)}</td><td class="${sz<0?"neg":sz>0?"pos":""}">${sUsd(sz)}</td><td>${sUsd(dd)}</td></tr>`}).join("")}</tbody>`;
    $("bChN").innerHTML=`<p>Per channel, the order-count effect includes cancellations. The channel effects add up to each channel's change; they differ slightly from the region split above because the channel mix also changed.</p>`}
  else{$("bCh").innerHTML="";$("bChN").innerHTML=cmp?`<p>Set the channel filter to "All channels" to compare the channels.</p>`:""}
}
function drawB(ms,fv,ov,mv,K,a,b,pa,pb,reg){
  const svg=$("bSvg"),W=Math.max(300,Math.round(svg.parentNode.clientWidth)||1060),sm=W<520,H=sm?250:280;svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  const pl=sm?44:58,pr=10,pt=16,pb2=sm?44:48,pw=W-pl-pr,ph=H-pt-pb2,n=ms.length,cw=pw/n,bw=Math.min(46,cw*.58);
  const raw=Math.max(...fv.filter(v=>v!=null),...ov.filter(v=>v!=null),0)||(K.u==="USD"?1000:.01),step=niceStep(raw/4),ymax=Math.ceil(raw/step)*step;
  const y=v=>pt+ph-ph*v/ymax,x=i=>pl+cw*i+cw/2;
  const tick=t=>K.u==="USD"?(t>=1000?"$"+(t/1000)+"k":"$"+t):(t*100).toFixed(step*100<1?1:0)+"%";
  let s="",lbl="";
  for(let t=0;t<=ymax+1e-9;t+=step)s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(t)}" y2="${y(t)}" stroke="${GRID}"/><text x="${pl-8}" y="${y(t)+4}" text-anchor="end" fill="${AX}" font-size="11">${tick(t)}</text>`;
  ms.forEach((m,i)=>{const v=fv[i],inC=m>=a&&m<=b,inP=m>=pa&&m<=pb,sel=S.m===m;
    if(v!=null&&v>0){const h=ph*v/ymax;s+=`<rect class="bar" data-m="${m}" x="${x(i)-bw/2}" y="${y(v)}" width="${bw}" height="${h}" rx="3" fill="${inC?GOLD:inP?"rgba(138,146,160,.18)":SLATE}" stroke="${sel?"#f3eee6":inP?SLATE2:"none"}" stroke-width="${sel?2:1.5}"><title>${MN(m)} 2026: ${K.f(v)}, ${mv[i].o} orders</title></rect>`;
      if(!sm||inC)lbl+=`<text x="${x(i)}" y="${y(v)-7}" text-anchor="middle" fill="${inC?GOLD2:"#c9c3b9"}" font-size="${sm?10:11}" font-weight="${inC?600:400}" stroke="#191b20" stroke-width="4" paint-order="stroke" pointer-events="none">${K.u==="USD"&&v>=1000?"$"+(v/1000).toFixed(1)+"k":K.f(v)}</text>`}
    else s+=`<text x="${x(i)}" y="${pt+ph-6}" text-anchor="middle" fill="${AX}" font-size="10">${v==null?"no orders":"0"}</text>`;
    s+=`<text x="${x(i)}" y="${H-pb2+18}" text-anchor="middle" fill="${inC?GOLD2:AX}" font-size="11" font-weight="${inC?600:400}">${MN(m)}${m===9?"*":""}</text><text x="${x(i)}" y="${H-pb2+34}" text-anchor="middle" fill="${AX}" font-size="${sm?9.5:10.5}">${mv[i].o}${sm?"":" orders"}</text>`;
    s+=`<rect class="bar" data-m="${m}" x="${pl+cw*i}" y="${pt}" width="${cw}" height="${ph}" fill="transparent"/>`});
  let d="",pen=false;ov.forEach((v,i)=>{if(v==null){pen=false;return}d+=(pen?"L":"M")+x(i).toFixed(1)+","+y(v).toFixed(1);pen=true});
  s+=`<path d="${d}" fill="none" stroke="${SLATE2}" stroke-width="1.6" stroke-dasharray="5 5" pointer-events="none"/>`;
  ov.forEach((v,i)=>{if(v!=null)s+=`<circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="#15171c" stroke="${SLATE2}" stroke-width="1.6" pointer-events="none"/>`});
  svg.innerHTML=s+lbl;
  svg.querySelectorAll(".bar").forEach(r=>r.onclick=()=>{const m=+r.dataset.m;S.m=S.m===m?null:m;render()});
}

