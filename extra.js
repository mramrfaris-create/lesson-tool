/* ===== إضافات v53: الإخوات والخصم + تنبيه الحصة اللي فاتت عند المسح ===== */
(function(){
  var L = window.__LX; if(!L) return;
  function st(){ return L.st(); }
  function cfg(){ return L.cfg(); }
  function gf(g){ var m = st().gmeta && st().gmeta[g]; return (m && Number(m.fee)) || 0; }
  function rules(){ var c = cfg(); if(!c.sibRule) c.sibRule = {}; return c.sibRule; }
  function short(d){ var p = String(d||"").split("-"); return p[2] ? (Number(p[2]) + "/" + Number(p[1])) : d; }
  function sibMsg(t, ok){ var el = document.getElementById("sibMsg"); if(!el) return; el.textContent = t; el.style.color = ok ? "#0B7A4B" : "#8A2B2B"; }

  /* ---------- 1) سعر الإخوات ---------- */
  window.__sibFee = function(s){
    if(!s || s.exempt) return null;
    if(Number(s.fee) > 0) return null;
    if(!s.sib) return null;
    var r = rules()[s.sib]; if(!r) return null;
    if(Number(r.amt) > 0) return Number(r.amt);
    if(Number(r.off) > 0) return Math.max(0, gf(s.group) - Number(r.off));
    return null;
  };
  function sibGroups(){
    var m = {}, out = [];
    st().students.forEach(function(s){ if(s.sib){ (m[s.sib] = m[s.sib] || []).push(s); } });
    Object.keys(m).forEach(function(k){ if(m[k].length > 1) out.push({id:k, list:m[k]}); });
    return out;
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
    if(!mode){ delete r[id]; } else { r[id] = {}; r[id][mode] = Number(val) || 0; }
    L.save(); redraw();
    sibMsg("اتحفظ", true);
  }
  function render(){
    var box = document.getElementById("sibList"); if(!box) return;
    if(box.contains(document.activeElement)) return;
    var gl = sibGroups();
    box.innerHTML = "";
    if(!gl.length){
      var p = document.createElement("p"); p.className = "small";
      p.textContent = "مفيش إخوات مربوطين لسه. اكتب كودين فوق ودوس «اربطهم كإخوات»، أو دوس «إخوات» جنب أي زوج في كارت «أسماء متشابهة» تحت.";
      box.appendChild(p); return;
    }
    gl.forEach(function(g){
      var r = rules()[g.id] || {};
      var mode = Number(r.amt) > 0 ? "amt" : (Number(r.off) > 0 ? "off" : "");
      var w = document.createElement("div");
      w.style.cssText = "border:1px solid #E3E8F0;border-radius:12px;padding:10px;margin-top:10px;background:#FBFCFE";
      var h = document.createElement("div"); h.style.cssText = "font-weight:700;color:var(--navy)";
      h.textContent = g.list.map(function(s){ return s.name; }).join("، ");
      w.appendChild(h);
      g.list.forEach(function(s){
        var f = window.__sibFee(s), base = Number(s.fee) > 0 ? Number(s.fee) : gf(s.group);
        var now = s.exempt ? 0 : (f != null ? f : base);
        var d = document.createElement("div"); d.className = "small";
        d.textContent = "• " + s.name + " — " + (s.group || "بدون مجموعة") + " • " + (s.exempt ? "معفي" : L.money(now) + " جنيه" + (f != null && f !== base ? " (بدل " + L.money(base) + ")" : ""));
        w.appendChild(d);
      });
      var row = document.createElement("div"); row.className = "row"; row.style.marginTop = "8px";
      var c1 = document.createElement("div"), c2 = document.createElement("div");
      var l1 = document.createElement("label"); l1.textContent = "طريقة الحساب";
      var sel = document.createElement("select"); sel.className = "sibmode";
      [["amt","مبلغ ثابت لكل واحد"],["off","خصم من سعر المجموعة"],["","سعر المجموعة عادي"]].forEach(function(o){
        var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op);
      });
      sel.value = mode;
      var l2 = document.createElement("label"); l2.textContent = "المبلغ (جنيه)";
      var inp = document.createElement("input"); inp.className = "sibval"; inp.inputMode = "numeric";
      inp.value = mode === "amt" ? (r.amt || "") : (mode === "off" ? (r.off || "") : "");
      inp.disabled = !mode;
      sel.onchange = function(){ inp.disabled = !sel.value; if(!sel.value) setRule(g.id, "", 0); };
      c1.appendChild(l1); c1.appendChild(sel); c2.appendChild(l2); c2.appendChild(inp);
      row.appendChild(c1); row.appendChild(c2); w.appendChild(row);
      var brow = document.createElement("div"); brow.style.cssText = "display:flex;gap:6px;margin-top:8px;flex-wrap:wrap";
      var sv = document.createElement("button"); sv.className = "btn gold"; sv.style.cssText = "width:auto;padding:8px 12px"; sv.textContent = "حفظ";
      sv.onclick = function(){
        if(!sel.value){ setRule(g.id, "", 0); return; }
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
  function card(){
    if(document.getElementById("sibCard")) return;
    var sim = document.getElementById("simCard");
    if(!sim || !sim.parentNode) return;
    var d = document.createElement("div"); d.className = "card"; d.id = "sibCard";
    d.innerHTML = '<h2>الإخوات والخصم</h2>' +
      '<p class="small">اربط الطلاب اللي إخوات، وحدد اللي بيدفعه كل واحد منهم (أو خصم من سعر المجموعة). الحساب بيتطبق تلقائي في المصاريف والتحصيل والرسائل.</p>' +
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

  /* ---------- 2) تنبيه الحصة اللي فاتت عند المسح ---------- */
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
