/* Wood check: three taps, a plain-language answer, and the answers go into the estimate form. */
(function () {
  "use strict";
  var f = document.getElementById("wood-check-form"); if (!f) { return; }
  var out = document.getElementById("wc-out"), go = document.getElementById("wc-go"), title = out.querySelector("h3"), text = out.querySelector(".wc-t"), list = out.querySelector("ol"), where = out.querySelector(".wc-w");
  var WHAT = { siding: ["Cedar siding", "Cedar or log siding stain"], logs: ["Log walls", "Cedar or log siding stain"], deck: ["Deck", "Deck or fence"], fence: ["Fence", "Deck or fence"] };
  var LOOK = {
    beads: ["Your seal is still working.", "Water that beads means the stain is still doing its job. The cheapest stain job is the one done before the wood turns gray, so plan the maintenance coat now.", ["Clean", "Dry", "Maintenance coat"], "water beads"],
    faded: ["Due for a maintenance coat.", "Penetrating stain wears away gradually. Caught at this stage, the wood is cleaned, dried and recoated before the boards turn gray.", ["Clean", "Dry", "Maintenance coat"], "faded color"],
    gray: ["Thirsty. The gray comes off first.", "That silver layer is sun-damaged fiber, and new stain over gray wood fails early. Under it there is usually sound wood that can come back.", ["Clean off the gray", "Brighten", "Dry", "Sand raised grain", "Stain"], "gray, soaks up water"],
    peeling: ["That is a film, not a stain.", "Paint or solid coating is sitting on top of the wood. It has to come off before a penetrating stain can soak in. Sometimes that is worth it and sometimes a good repaint is the practical answer. We go through both with you.", ["Look at what is on it", "Remove or repaint", "Clean and dry", "Finish"], "peeling coating"]
  };
  var PLACE = { golden: ["In Golden, the dependable window for outside work runs from late spring to early fall. Winter is the time to get on the list.", "Golden"], high: ["Above 7,000 feet the season is shorter and the earliest weeks book first. Send photos now and pick a spring date.", "above 7,000 ft"] };
  function val(n) { var x = f.querySelector("input[name=" + n + "]:checked"); return x && x.value; }
  function paint() {
    var a = val("wc_what"), b = val("wc_look"), c = val("wc_where"); if (!a || !b || !c) { return; }
    var L = LOOK[b], steps = L[2].slice(); if (a === "logs" && b === "gray") { steps.splice(4, 0, "Seal open checks"); }
    title.textContent = L[0]; text.textContent = L[1]; list.textContent = ""; steps.forEach(function (s) { var li = document.createElement("li"); li.textContent = s; list.appendChild(li); });
    where.textContent = PLACE[c][0]; go.textContent = "Send this with my free estimate"; out.setAttribute("data-look", b);
  }
  f.addEventListener("change", paint); f.addEventListener("submit", function (e) { e.preventDefault(); });
  go.addEventListener("click", function () {
    var a = val("wc_what"), b = val("wc_look"), c = val("wc_where"), p = document.getElementById("g1s"), m = document.getElementById("g1m"); if (!p || !m) { return; }
    for (var i = 0; i < p.options.length; i++) { if (p.options[i].text === WHAT[a][1]) { p.selectedIndex = i; } }
    var line = "Wood check: " + WHAT[a][0] + ", " + LOOK[b][3] + ", " + PLACE[c][1] + "."; m.value = (m.value.replace(/\n?Wood check: [^\n]*/g, "") + "\n" + line).trim();
  });
  paint();
})();
