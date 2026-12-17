"use strict";
/* Sabri Studios web demo — no build step, works from file:// */
(function () {
  var P = window.KANO_PRESETS;
  var selectedProvider = "pollinations-image";

  function fill(id, items, allowNone) {
    var el = document.getElementById(id);
    if (allowNone) {
      var o = document.createElement("option");
      o.value = ""; o.textContent = "— بدون —";
      el.appendChild(o);
    }
    items.forEach(function (p) {
      var opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.name_ar + " · " + p.name_en;
      el.appendChild(opt);
    });
    return el;
  }
  function byId(items, id) {
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }
  function val(id) { return document.getElementById(id).value.trim(); }

  fill("cameraMove", P["camera-moves"]);
  fill("lens", P.lenses, true);
  fill("lighting", P.lighting, true);
  fill("emotion", P.emotions, true);
  fill("vfx", P.vfx, true);
  document.getElementById("cameraMove").value = "slow-push-in";
  document.getElementById("lens").value = "anamorphic-40";
  document.getElementById("lighting").value = "neon-noir";

  var provBox = document.getElementById("providers");
  window.KanoProviders.PROVIDERS.forEach(function (p) {
    var d = document.createElement("div");
    d.className = "provider" + (p.id === selectedProvider ? " selected" : "");
    d.innerHTML = "<b></b><span class='badge " + p.cost + "'>" +
      p.cost.toUpperCase() + "</span> <small>" + p.kind + "</small>";
    d.querySelector("b").textContent = p.name;
    d.title = p.notes;
    d.onclick = function () {
      selectedProvider = p.id;
      provBox.querySelectorAll(".provider").forEach(function (x) { x.classList.remove("selected"); });
      d.classList.add("selected");
      render();
    };
    provBox.appendChild(d);
  });

  function render() {
    var character = null;
    if (val("charName") || val("charOutfit") || val("charHair")) {
      character = {
        name: val("charName") || null,
        age: val("charAge") ? Number(val("charAge")) : null,
        hair: val("charHair") || null,
        outfit: val("charOutfit") || null,
        signature: val("charSignature") || null
      };
    }
    try {
      var out = window.KanoCompiler.compilePrompt({
        subject: val("subject"),
        action: val("action"),
        setting: val("setting"),
        cameraMove: byId(P["camera-moves"], val("cameraMove")),
        lens: byId(P.lenses, val("lens")),
        lighting: byId(P.lighting, val("lighting")),
        emotion: byId(P.emotions, val("emotion")),
        vfx: byId(P.vfx, val("vfx")),
        character: character,
        aspect: val("aspect"),
        duration: Number(val("duration")) || 5
      });
      document.getElementById("promptOut").value = out.prompt;
      document.getElementById("negativeOut").value = out.negativePrompt;
    } catch (e) {
      document.getElementById("promptOut").value = "⚠ " + e.message;
    }
  }

  document.querySelectorAll("input,select").forEach(function (el) {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  document.getElementById("copyBtn").onclick = function () {
    var t = document.getElementById("promptOut");
    t.select();
    if (navigator.clipboard) navigator.clipboard.writeText(t.value);
    else document.execCommand("copy");
    this.textContent = "اتنسخ ✓";
    var btn = this;
    setTimeout(function () { btn.textContent = "انسخ البرومبت"; }, 1500);
  };

  var ASPECT_SIZE = {
    "9:16": [432, 768], "16:9": [768, 432], "1:1": [768, 768],
    "4:5": [614, 768], "2.39:1": [768, 321]
  };
  var lastObjectUrl = null;

  document.getElementById("generateBtn").onclick = function () {
    var status = document.getElementById("genStatus");
    var result = document.getElementById("genResult");
    var btn = this;
    if (selectedProvider !== "pollinations-image") {
      status.textContent = "المزود ده لسه مش متوصل. اختار Pollinations (image) المجاني عشان تولّد دلوقتي، من غير مفتاح ولا دفع.";
      return;
    }
    var prompt = document.getElementById("promptOut").value.trim();
    if (!prompt || prompt.charAt(0) === "⚠") {
      status.textContent = "اكتب موضوع اللقطة الأول.";
      return;
    }
    var size = ASPECT_SIZE[val("aspect")] || ASPECT_SIZE["9:16"];
    var url = "https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt)
      + "?model=flux&width=" + size[0] + "&height=" + size[1]
      + "&seed=" + Math.floor(Math.random() * 100000);
    btn.disabled = true;
    status.textContent = "بيولّد الصورة مجانًا… ممكن تاخد شوية ثواني.";
    fetch(url).then(function (res) {
      if (res.status === 402 || res.status === 429) {
        throw new Error("الخدمة المجانية مشغولة دلوقتي (الحد: صورة كل 45 ثانية تقريبًا). استنى شوية وجرّب تاني.");
      }
      if (!res.ok) throw new Error("الخدمة ردت بخطأ " + res.status + "، جرّب تاني.");
      return res.blob();
    }).then(function (blob) {
      if (!blob || blob.type.indexOf("image") !== 0) throw new Error("الرد مش صورة، جرّب تاني.");
      if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
      lastObjectUrl = URL.createObjectURL(blob);
      result.innerHTML = "";
      var img = document.createElement("img");
      img.src = lastObjectUrl;
      img.alt = "Sabri Studios generated still";
      img.className = "generated";
      result.appendChild(img);
      var dl = document.createElement("a");
      dl.href = lastObjectUrl;
      dl.download = "sabri-studios-still.jpg";
      dl.textContent = "⬇️ نزّل الصورة";
      dl.className = "download";
      result.appendChild(dl);
      status.textContent = "اتولدت ✓ مجانًا بـ Pollinations، من غير مفتاح ولا دفع.";
    }).catch(function (e) {
      status.textContent = "⚠ " + e.message;
    }).then(function () { btn.disabled = false; });
  };

  document.getElementById("randomBtn").onclick = function () {
    ["cameraMove", "lens", "lighting", "emotion", "vfx"].forEach(function (id) {
      var el = document.getElementById(id);
      el.selectedIndex = Math.floor(Math.random() * el.options.length);
    });
    render();
  };

  render();
})();
