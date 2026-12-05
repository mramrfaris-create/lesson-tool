/* ===== إضافات: الإخوات والخصم + اقتراحات الإخوات + تنبيه الحصة اللي فاتت عند المسح ===== */
(function(){
  var L = window.__LX; if(!L) return;
  function st(){ return L.st(); }
  function cfg(){ return L.cfg(); }
  function gf(g){ var m = st().gmeta && st().gmeta[g]; return (m && Number(m.fee)) || 0; }
  function rules(){ var c = cfg(); if(!c.sibRule) c.sibRule = {}; return c.sibRule; }
  function nos(){ var c = cfg(); if(!c.sibNo) c.sibNo = {}; return c.sibNo; }
  function short(d){ var p = String(d||"").split("-"); return p[2] ? (Number(p[2]) + "/" + Number(p[1])) : d; }
  function sibMsg(t, ok){ var el = document.getElementById("sibMsg"); if(!el) return; el.textContent = t; el.style.color = ok ? "#0B7A4B" : "#8A2B2B"; }

  /* ---------- سعر الإخوات ---------- */
  function baseFee(s){
    if(!s || s.exempt) return 0;
    var f = Number(s.fee) || 0;
    return f > 0 ? f : gf(s.group);
  }
  function sibList(s){ return (s && s.sib) ? st().students.filter(function(x){ return x.sib === s.sib; }) : []; }

  window.__sibFee = function(s){
    if(!s || s.exempt || !s.sib) return null;
    var g = sibList(s); if(g.length < 2) return null;
    var r = rules()[s.sib] || {};
    if(Number(r.amt) > 0) return Number(r.amt);
    if(Number(r.off) > 0) return Math.max(0, baseFee(s) - Number(r.off));
    if(r.mode === "g") return null;
    var bases = g.map(baseFee), mx = Math.max.apply(null, bases), b = baseFee(s);
    if(b >= mx){
      var tops = g.filter(function(x){ return baseFee(x) === mx; }).sort(function(a,b2){ return a.code - b2.code; });
      if(tops.length && tops[0].code === s.code) return b;
    }
    return Math.round(b / 2);
  };

  /* ---------- اقتراحات الإخوات (نفس الرقم / نفس العيلة) ---------- */
  function nk(n){
    return String(n||"").replace(/[\u064B-\u065F\u0670\u0640]/g,"")
      .replace(/[\u0622\u0623\u0625\u0671]/g,"\u0627").replace(/\u0649/g,"\u064A")
      .replace(/\u0629/g,"\u0647").replace(/\s+/g," ").trim();
  }
  function phoneKey(s){
    var d = String(s.phone || "").replace(/\D/g,"");
    if(!d) d = String(s.sphone || "").replace(/\D/g,"");
    if(d.length < 9) return "";
    if(d.indexOf("00") === 0) d = d.slice(2);
    if(d.length === 10 && d.charAt(0) === "1") d = "0" + d;
    return d.slice(-9);
  }
  function nameKey(n){
    var t = nk(n).split(" ").filter(Boolean);
    if(t.length < 3) return "";
    return t[t.length-1] + "|" + t[t.length-2];
  }
  function clusterKey(g){ return g.map(function(s){ return s.code; }).sort(function(a,b){ return a - b; }).join("-"); }
  function suggestions(){
    var arr = st().students.slice(), par = {};
    arr.forEach(function(s){ par[s.code] = s.code; });
    function find(x){ while(par[x] !== x){ x = par[x] = par[par[x]]; } return x; }
    function uni(a,b){ a = find(a); b = find(b); if(a !== b) par[b] = a; }
    var byPh = {}, byNm = {};
    arr.forEach(function(s){
      var p = phoneKey(s);
      if(p){ if(byPh[p] != null) uni(byPh[p], s.code); else byPh[p] = s.code; }
      var k = nameKey(s.name);
      if(k){ if(byNm[k] != null) uni(byNm[k], s.code); else byNm[k] = s.code; }
    });
    var out = {};
    arr.forEach(function(s){ var r = find(s.code); (out[r] = out[r] || []).push(s); });
    return Object.keys(out).map(function(k){ return out[k]; }).filter(function(g){
      if(g.length < 2) return false;
      if(nos()[clusterKey(g)]) return false;
      var sid = g[0].sib;
      if(sid && g.every(function(s){ return s.sib === sid; })) return false;
      return true;
    });
  }
  function reason(g){
    var p0 = phoneKey(g[0]);
    if(p0 && g.every(function(s){ return phoneKey(s) === p0; })) return "نفس رقم ولي الأمر";
    return "نفس اسم العائلة";
  }
  function confirmCluster(g){
    var id = g[0].sib || ("f" + g[0].code + "-" + Date.now()), codes = {};
    g.forEach(function(s){ codes[s.code] = 1; });
    st().students.forEach(function(s){ if(codes[s.code] || (s.sib && s.sib === id)) s.sib = id; });
    delete nos()[clusterKey(g)];
    L.save(); redraw();
    sibMsg("اتربطوا كإخوات: " + g.map(function(s){ return s.name; }).join("، "), true);
  }

  function link(a, b){
    if(!a || !b){ sibMsg("اكتب كودين موجودين في البرنامج", false); return; }
    if(a.code === b.code){ sibMsg("نفس الكود، اختار طالبين مختلفين", false); return; }
    var id = a.sib || b.sib || ("f" + a.code + "-" + Date.now());
    st().students.forEach(function(s){
      if(s.code === a.code || s.code === b.code || (s.sib && s.sib === id)) s.sib = id;
    });
    L.save(); redraw();
    sibMsg("اتربطوا كإخوات: " + a.name + " و" + b.name, true);
  }
  function unlink(id){
    st().students.forEach(function(s){ if(s.sib === id) delete s.sib; });
    delete rules()[id];
    L.save(); redraw();
    sibMsg("اتفك الربط", true);
  }
  function setRule(id, mode, val){
    var r = rules();
    if(mode === "half"){ delete r[id]; }
    else if(mode === "g"){ r[id] = {mode:"g"}; }
    else { r[id] = {}; r[id][mode] = Number(val) || 0; }
    L.save(); redraw();
    sibMsg("اتحفظ", true);
  }

  function render(){
    var box = document.getElementById("sibList"); if(!box) return;
    if(box.contains(document.activeElement)) return;
    box.innerHTML = "";
    var sug = suggestions();
    if(sug.length){
      var sh = document.createElement("div");
      sh.style.cssText = "margin-top:10px;border:1px dashed #C9A227;border-radius:12px;padding:10px;background:#FFFDF4";
      var h1 = document.createElement("div"); h1.style.cssText = "font-weight:700;color:#8A6100";
      h1.textContent = "اقتراحات إخوات (" + sug.length + ") — راجعها وأكّد أو ارفض";
      sh.appendChild(h1);
      sug.slice(0, 12).forEach(function(g){
        var d = document.createElement("div"); d.style.cssText = "border-top:1px solid #F0E6C8;padding-top:8px;margin-top:8px";
        var n = document.createElement("div"); n.style.fontWeight = "700";
        n.textContent = g.map(function(s){ return s.name; }).join("، ");
        var r = document.createElement("div"); r.className = "small";
        r.textContent = reason(g) + " • أكواد: " + g.map(function(s){ return s.code; }).join(" / ");
        d.appendChild(n); d.appendChild(r);
        var row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;margin-top:6px;flex-wrap:wrap";
        var ok = document.createElement("button"); ok.className = "btn gold sibok"; ok.style.cssText = "width:auto;padding:8px 12px"; ok.textContent = "إخوات ✔";
        ok.onclick = function(){ confirmCluster(g); };
        var no = document.createElement("button"); no.className = "btn ghost sibno"; no.style.cssText = "width:auto;padding:8px 12px"; no.textContent = "مش إخوات ✗";
        no.onclick = function(){ nos()[clusterKey(g)] = 1; L.save(); redraw(); sibMsg("اترفضت", true); };
        row.appendChild(ok); row.appendChild(no); d.appendChild(row);
        sh.appendChild(d);
      });
      box.appendChild(sh);
    }
    var gl = sibGroups();
    if(!gl.length){
      var p = document.createElement("p"); p.className = "small";
      p.textContent = "مفيش إخوات مربوطين لسه. اكتب كودين فوق ودوس «اربطهم كإخوات»، أو أكّد من الاقتراحات فوق، أو دوس «إخوات» جنب أي زوج في كارت «أسماء متشابهة» تحت.";
      box.appendChild(p); return;
    }
    gl.forEach(function(g){
      var r = rules()[g.id] || {};
      var mode = Number(r.amt) > 0 ? "amt" : (Number(r.off) > 0 ? "off" : (r.mode === "g" ? "g" : "half"));
      var w = document.createElement("div");
      w.style.cssText = "border:1px solid #E3E8F0;border-radius:12px;padding:10px;margin-top:10px;background:#FBFCFE";
      var h = document.createElement("div"); h.style.cssText = "font-weight:700;color:var(--navy)";
      h.textContent = g.list.map(function(s){ return s.name; }).join("، ");
      w.appendChild(h);
      g.list.forEach(function(s){
        var f = window.__sibFee(s), base = baseFee(s);
        var now = s.exempt ? 0 : (f != null ? f : base);
        var d = document.createElement("div"); d.className = "small";
        d.textContent = "• " + s.name + " — " + (s.group || "بدون مجموعة") + " • " + (s.exempt ? "معفي" : L.money(now) + " جنيه" + (f != null && f !== base ? " (بدل " + L.money(base) + ")" : ""));
        w.appendChild(d);
      });
      var row = document.createElement("div"); row.className = "row"; row.style.marginTop = "8px";
      var c1 = document.createElement("div"), c2 = document.createElement("div");
      var l1 = document.createElement("label"); l1.textContent = "طريقة الحساب";
      var sel = document.createElement("select"); sel.className = "sibmode";
      [["half","نصف للباقي (افتراضي)"],["amt","مبلغ ثابت لكل واحد"],["off","خصم من سعر المجموعة"],["g","سعر المجموعة للكل"]].forEach(function(o){
        var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op);
      });
      sel.value = mode;
      var l2 = document.createElement("label"); l2.textContent = "المبلغ (جنيه)";
      var inp = document.createElement("input"); inp.className = "sibval"; inp.inputMode = "numeric";
      inp.value = mode === "amt" ? (r.amt || "") : (mode === "off" ? (r.off || "") : "");
      inp.disabled = (mode === "half" || mode === "g");
      sel.onchange = function(){
        inp.disabled = (sel.value === "half" || sel.value === "g");
        if(sel.value === "half" || sel.value === "g") setRule(g.id, sel.value);
      };
      c1.appendChild(l1); c1.appendChild(sel); c2.appendChild(l2); c2.appendChild(inp);
      row.appendChild(c1); row.appendChild(c2); w.appendChild(row);
      var brow = document.createElement("div"); brow.style.cssText = "display:flex;gap:6px;margin-top:8px;flex-wrap:wrap";
      var sv = document.createElement("button"); sv.className = "btn gold"; sv.style.cssText = "width:auto;padding:8px 12px"; sv.textContent = "حفظ";
      sv.onclick = function(){
        if(sel.value === "half" || sel.value === "g"){ setRule(g.id, sel.value); return; }
        var v = Number(L.toEn(inp.value));
        if(!(v > 0)){ sibMsg("اكتب مبلغ صحيح", false); return; }
        setRule(g.id, sel.value, v);
      };
      var ub = document.createElement("button"); ub.className = "btn ghost"; ub.style.cssText = "width:auto;padding:8px 12px"; ub.textContent = "فك الربط";
      ub.onclick = function(){ unlink(g.id); };
      brow.appendChild(sv); brow.appendChild(ub); w.appendChild(brow);
      box.appendChild(w);
    });
  }
  function sibGroups(){
    var m = {}, out = [];
    st().students.forEach(function(s){ if(s.sib){ (m[s.sib] = m[s.sib] || []).push(s); } });
    Object.keys(m).forEach(function(k){ if(m[k].length > 1) out.push({id:k, list:m[k]}); });
    return out;
  }
  function card(){
    if(document.getElementById("sibCard")) return;
    var sim = document.getElementById("simCard");
    if(!sim || !sim.parentNode) return;
    var d = document.createElement("div"); d.className = "card"; d.id = "sibCard";
    d.innerHTML = '<h2>الإخوات والخصم</h2>' +
      '<p class="small">الافتراضي: الإخوات بيدفعوا سعر المجموعة، الأكبر سعرًا يدفع سعره كامل والباقي نصف سعره. تقدر تغيّرها لمبلغ ثابت أو خصم لكل مجموعة.</p>' +
      '<div class="row"><div><label for="sibA">كود الطالب الأول</label><input id="sibA" inputmode="numeric" placeholder="مثال: 12"></div>' +
      '<div><label for="sibB">كود الطالب التاني</label><input id="sibB" inputmode="numeric" placeholder="مثال: 34"></div></div>' +
      '<button class="btn gold" id="sibLink" style="margin-top:8px">اربطهم كإخوات</button>' +
      '<div class="small" id="sibMsg" style="margin-top:6px"></div>' +
      '<div id="sibList"></div>';
    sim.parentNode.insertBefore(d, sim);
    var go = function(){
      var a = L.byCode(Number(L.toEn(document.getElementById("sibA").value)));
      var b = L.byCode(Number(L.toEn(document.getElementById("sibB").value)));
      link(a, b);
    };
    document.getElementById("sibLink").onclick = go;
    ["sibA","sibB"].forEach(function(id){
      var e = document.getElementById(id);
      e.onkeydown = function(ev){ if(ev.key === "Enter"){ ev.preventDefault(); go(); } };
    });
  }
  function patchSim(){
    var ul = document.getElementById("simList"); if(!ul) return;
    Array.prototype.forEach.call(ul.children, function(li){
      if(li.querySelector(".sibx")) return;
      var codes = [];
      Array.prototype.forEach.call(li.querySelectorAll("button"), function(b){
        var m = /كود\s*(\d+)/.exec(b.textContent || "");
        if(m && codes.indexOf(Number(m[1])) < 0) codes.push(Number(m[1]));
      });
      if(codes.length < 2) return;
      var b = document.createElement("button");
      b.className = "btn ghost sibx"; b.textContent = "إخوات";
      b.style.cssText = "width:auto;margin-top:6px;margin-left:6px";
      b.onclick = function(){ link(L.byCode(codes[0]), L.byCode(codes[1])); };
      li.appendChild(b);
    });
  }
  function patchRows(){
    var ul = document.getElementById("stuList"); if(!ul) return;
    Array.prototype.forEach.call(ul.children, function(li){
      var sp = li.querySelector(".who span"); if(!sp || sp.getAttribute("data-sibx")) return;
      var m = /^كود (\d+)/.exec(sp.textContent || ""); if(!m) return;
      var s = L.byCode(Number(m[1])); if(!s) return;
      if(window.__sibFee(s) != null && sp.textContent.indexOf("(سعر المجموعة)") >= 0){
        sp.textContent = sp.textContent.replace("(سعر المجموعة)", "(سعر الإخوات)");
      }
      sp.setAttribute("data-sibx", "1");
    });
  }

  /* ---------- تنبيه الحصة اللي فاتت عند المسح ---------- */
  function lastSess(s){
    var today = L.todayISO(), best = null;
    st().sessions.forEach(function(x){
      if(x.group !== s.group || x.cancelled) return;
      var d = String(x.date || "");
      if(!d || d >= today) return;
      if(!best || d > String(best.date)) best = x;
    });
    return best;
  }
  function prevInfo(s){
    var x = lastSess(s); if(!x) return null;
    var c = String(s.code), pr = (x.present||[]).map(String), ab = (x.absent||[]).map(String);
    if(ab.indexOf(c) >= 0) return {state:"absent", date:x.date};
    if(pr.indexOf(c) < 0) return {state:"norec", date:x.date};
    return {state:"present", date:x.date};
  }
  window.__pcHold = function(code){
    var s = L.byCode(Number(code)); if(!s) return false;
    var i = prevInfo(s); return !!(i && i.state !== "present");
  };
  window.__pcExtra = function(code, box){
    var s = L.byCode(Number(code)); if(!s) return;
    var i = prevInfo(s); if(!i || i.state === "present") return;
    var d = document.createElement("div");
    d.className = "small";
    d.style.cssText = "margin-top:8px;padding:8px 10px;border-radius:10px;font-weight:700;background:" + (i.state === "absent" ? "#FDF0C9" : "#EEF3FB") + ";color:" + (i.state === "absent" ? "#8A6100" : "#33415C");
    d.textContent = i.state === "absent"
      ? "⚠️ كان غايب الحصة اللي فاتت (" + short(i.date) + ")"
      : "ℹ️ الحصة اللي فاتت (" + short(i.date) + ") مش متسجلة للطالب ده";
    var rw = box.querySelector(".row");
    if(rw) box.insertBefore(d, rw); else box.appendChild(d);
  };

  function redraw(){ try{ L.renderAll(); }catch(e){} }
  window.__xRender = function(){ card(); render(); patchSim(); patchRows(); };
  card();
  try{ render(); }catch(e){}
  setTimeout(function(){ try{ window.__xRender(); }catch(e){} }, 400);
})();
