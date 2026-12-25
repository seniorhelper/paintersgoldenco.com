/* Golden CO Painters hero. Two matched pictures of the same log wall (dry gray, freshly stained) are blended
   live by a small capillary simulation: stain is laid on, soaks in, and runs along the grain, faster in open fibres.
   Water beads on stained wood and soaks into bare wood. Original artwork and code. */
(function () {
  "use strict";
  var hero = document.getElementById("wood-hero"); if (!hero) { return; }
  var stage = hero.querySelector(".wh-stage"), still = stage.querySelector("img"), cv = stage.querySelector("canvas"), hint = hero.querySelector(".wh-hint");
  var btn = hero.querySelector("[data-stain-cta]"), swatches = [].slice.call(hero.querySelectorAll(".wh-tones button"));
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tone = "", TONES = { honey: [1.46, 1.50, 1.45, .0], cedar: [1, 1, 1, 0], walnut: [.64, .62, .60, .25] };

  /* ---- the tone a visitor picks goes with them to the estimate form ---- */
  function prefill() {
    var p = document.getElementById("g1s"), m = document.getElementById("g1m"); if (!p || !m) { return; }
    for (var i = 0; i < p.options.length; i++) { if (/cedar or log/i.test(p.options[i].text)) { p.selectedIndex = i; } }
    var line = tone ? "Stain tone I like: " + tone + "." : "";
    if (!m.value || /^Stain tone I like: \w+\.$/.test(m.value)) { m.value = line; }
  }
  if (btn) { btn.addEventListener("click", prefill); }
  swatches.forEach(function (b) {
    b.addEventListener("click", function () {
      tone = b.getAttribute("data-tone"); swatches.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      if (btn) { btn.textContent = "Get my free " + tone + " stain estimate"; }
      want = TONES[tone].slice(); prefill(); if (api) { api.refill(); }
    });
  });
  var want = TONES.cedar.slice(), have = want.slice(), api = null;

  function plain() { var so = stage.querySelector("source"); if (so) { so.remove(); } still.src = stage.getAttribute("data-half"); if (hint) { hint.classList.add("off"); } cv.classList.remove("on"); }
  var g = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true }); if (!g) { plain(); return; }
  var half = g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float");
  g.getExtension("OES_texture_half_float_linear");
  var small = matchMedia("(max-width:900px)").matches, base = stage.getAttribute(small ? "data-phone" : "data-wide"), AR = +stage.getAttribute(small ? "data-phone-ar" : "data-wide-ar");
  var SW = small ? 384 : 576, SH = Math.round(SW / AR), LOGS = (stage.getAttribute(small ? "data-phone-logs" : "data-wide-logs")).split(" ").map(Number), X0 = small ? .10 : .51;

  var V = "#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  var SIM = "#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D s,d;uniform vec2 px;uniform vec4 b[4];uniform vec2 k;uniform float dt;" +
    "float hh(vec2 p){return fract(sin(dot(floor(p),vec2(12.99,78.23)))*43758.5);}float strk(vec2 q){float y=q.y+.012*sin(q.x*9.+q.y*22.),r=0.;for(int i=0;i<3;i++){float f=i==0?64.:i==1?150.:310.;float gx=q.x*(i==0?2.6:5.+3.*float(i))+hh(vec2(3.,y*f))*7.,a=hh(vec2(gx,y*f)),b=hh(vec2(gx+1.,y*f)),t=smoothstep(0.,1.,fract(gx));r+=mix(a,b,t)*(i==0?.42:i==1?.34:.24);}return r;}" +
    "float perm(vec2 q){vec3 c=texture(d,vec2(q.x,1.-q.y)).rgb;float l=dot(c,vec3(.33));vec3 u=texture(d,vec2(q.x,1.-q.y)+vec2(0.,px.y*1.6)).rgb,w=texture(d,vec2(q.x,1.-q.y)-vec2(0.,px.y*1.6)).rgb;return clamp(.30+(l-.5*dot(u+w,vec3(.33)))*4.+(strk(q)-.5)*2.6,.03,1.);}" +
    "void main(){vec4 c=texture(s,v);float a=perm(v);vec2 dir=normalize(vec2(1.,(v.y-.5)*k.x+k.y));vec2 X=dir*px,Y=vec2(0.,px.y);" +
    "float g=c.g,n1=texture(s,v+X).g,n2=texture(s,v-X).g,n3=texture(s,v+X*2.5).g,n4=texture(s,v-X*2.5).g,u=texture(s,v+Y).g,w=texture(s,v-Y).g;" +
    "float fl=a*(.23*(n1+n2-2.*g)+.20*(n3+n4-2.*g))+.018*(u+w-2.*g);g=max(0.,g+fl);" +
    "float t=.030*dt*g*(1.15-c.r);c.r=min(1.,c.r+t*2.1);g=max(0.,g-t*.72-.0006*dt);" +
    "vec4 wn=texture(s,v+X*1.5),wm=texture(s,v-X*1.5);c.b+=a*.16*(wn.b+wm.b-2.*c.b)+.02*(texture(s,v+Y).b+texture(s,v-Y).b-2.*c.b);c.b*=1.-.0011*dt;" +
    "for(int i=0;i<4;i++){if(b[i].z!=0.){vec2 q=(v-b[i].xy)/vec2(abs(b[i].z)*1.5,abs(b[i].z)*px.y/px.x);float f=exp(-dot(q,q)*1.4);if(b[i].z>0.)g=min(1.5,g+f*b[i].w*(.55+.9*a));else{c.b=min(1.,c.b+f*b[i].w);}}}" +
    "c.g=g;c.a=mix(c.a,step(.12,g),.04);o=c;}";
  var LIB = "float hh(vec2 p){return fract(sin(dot(floor(p),vec2(12.99,78.23)))*43758.5);}float strk(vec2 q){float y=q.y+.012*sin(q.x*9.+q.y*22.),r=0.;for(int i=0;i<3;i++){float f=i==0?64.:i==1?150.:310.;float gx=q.x*(i==0?2.6:5.+3.*float(i))+hh(vec2(3.,y*f))*7.,a=hh(vec2(gx,y*f)),b=hh(vec2(gx+1.,y*f)),t=smoothstep(0.,1.,fract(gx));r+=mix(a,b,t)*(i==0?.42:i==1?.34:.24);}return r;}" + "uniform sampler2D s,d,w;uniform vec4 tone;uniform vec2 px;" +
    "vec3 scene(vec2 q){vec2 f=vec2(q.x,1.-q.y);vec4 wt=texture(w,f);vec3 a=texture(d,f).rgb,b=wt.rgb;vec4 c=texture(s,q)*smoothstep(.55,.95,wt.a);" +
    "float la=dot(a,vec3(.33)),fib=la-dot(textureLod(d,f,3.).rgb,vec3(.33));" +
    "float sk=strk(q)-.5;float cr=c.r+(fib*.5+sk*.75)*smoothstep(.015,.14,c.r)*(1.-smoothstep(.45,.95,c.r));float m=smoothstep(.17,.36,cr);float front=smoothstep(.03,.24,cr+c.g*.4)*(1.-m);" +
    "float lb=dot(b,vec3(.3,.5,.2));b=mix(b,vec3(lb),tone.w)*tone.rgb;b=b/(1.+max(vec3(0.),b-.72)*.7);" +
    "a*=mix(vec3(1.),vec3(.52,.49,.46),clamp(c.b*1.25+fib*c.b,0.,1.));a*=mix(vec3(1.),vec3(.62,.47,.34),front);" +
    "vec3 r=mix(a,b,m);float wet=clamp(c.g*1.5,0.,1.)*m;r*=1.-.17*wet;" +
    "float hx=dot(textureLod(w,f-vec2(.7,1.3)*px,0.).rgb-textureLod(w,f+vec2(.7,1.3)*px,0.).rgb,vec3(.33));r+=wet*(max(0.,-hx*1.5+la*.42-.17))*vec3(1.,.95,.84)*.62;return r;}";
  var DRAW = "#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform vec4 fit;" + LIB + "void main(){vec2 q=vec2(v.x*fit.x+fit.z,v.y*fit.y+fit.w);o=vec4(scene(q),1.);}";
  var DV = "#version 300 es\nin vec2 p;in vec4 a;in vec2 e;out vec2 c;out vec2 at;out vec3 r;uniform vec4 fit;uniform float ar;void main(){c=p*1.7;at=a.xy;r=vec3(a.z,e);vec2 q=a.xy+c*vec2(a.z,a.z*ar)*vec2(1.,e.x);vec2 u=(q-fit.zw)/fit.xy;gl_Position=vec4(u*2.-1.,0.,1.);}";
  var DF = "#version 300 es\nprecision highp float;in vec2 c;in vec2 at;in vec3 r;out vec4 o;uniform float ar;" + LIB +
    "void main(){vec2 q=c;q.x*=1.+.16*q.y;float d=length(q);vec2 sh=c-vec2(.30,-.36);float s=.50*smoothstep(1.35,.55,length(sh));" +
    "if(d>1.04){o=vec4(.05,.02,0.,s*r.z);return;}float z=sqrt(max(0.,1.-d*d));vec3 n=normalize(vec3(q,z*1.25+.12));" +
    "vec2 rf=at+(-q*.62*(1.-z*.35))*vec2(r.x,r.x*ar);vec3 b=scene(rf);vec2 L=normalize(vec2(-.6,.7));float t=dot(q,L);" +
    "b*=mix(1.55,.52,smoothstep(-.95,.85,t));b+=vec3(1.,.72,.40)*.40*smoothstep(.35,-.95,t)*smoothstep(1.,.55,d);b*=1.-.55*smoothstep(.80,1.02,d);" +
    "b=mix(b,vec3(.80,.90,1.),.55*pow(1.-n.z,3.)*step(0.,q.y+.2));vec2 h=(q-L*.52)*mat2(.76,.65,-.65,.76);" +
    "float sp=smoothstep(.26,.15,abs(h.x))*smoothstep(.17,.09,abs(h.y));b=mix(b,vec3(1.,.985,.95),sp*.96);b+=.5*exp(-dot(q+L*.62,q+L*.62)*70.);" +
    "float a=smoothstep(1.03,.95,d);o=vec4(b,max(a,s*(1.-a))*r.z);}";

  function prog(vs, fs) {
    var P = g.createProgram(); [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(function (x) { var s = g.createShader(x[0]); g.shaderSource(s, x[1]); g.compileShader(s); g.attachShader(P, s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { throw new Error(g.getShaderInfoLog(s) || "shader"); } });
    g.bindAttribLocation(P, 0, "p"); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) { throw new Error("link"); }
    var U = {}, n = g.getProgramParameter(P, g.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var a = g.getActiveUniform(P, i).name; U[a.replace("[0]", "")] = g.getUniformLocation(P, a); } U.P = P; return U;
  }
  function target() {
    var t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
    if (half) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, SW, SH, 0, g.RGBA, g.HALF_FLOAT, null); } else { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, SW, SH, 0, g.RGBA, g.UNSIGNED_BYTE, null); }
    [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (k) { g.texParameteri(g.TEXTURE_2D, k[0], k[1]); });
    var f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); return { t: t, f: f };
  }
  function photo(im) {
    var t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t;
  }
  function load(u) { return new Promise(function (ok, no) { var i = new Image(); i.decoding = "async"; i.onload = function () { ok(i); }; i.onerror = no; i.src = u; }); }

  function start(dry, wet) {
    var pS = prog(V, SIM), pD = prog(V, DRAW), pR = prog(DV, DF), A = target(), B = target(), tD = photo(dry), tW = photo(wet), fit = [1, 1, 0, 0], W = 0, H = 0;
    var quad = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, quad); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    var inst = g.createBuffer(), la = g.getAttribLocation(pR.P, "a"), le = g.getAttribLocation(pR.P, "e");
    /* coarse copy of where stain is, so drops know whether to bead or soak */
    var CW = 64, CH = 32, coat = new Float32Array(CW * CH), que = [], drops = [], raf = 0, seen = true, last = 0, T = 0, busy = 0, touched = false, plan = [], rainTill = 0, nextDrop = 0, swept = 0;
    function mark(x, y, r, a) { for (var j = 0; j < CH; j++) { for (var i = 0; i < CW; i++) { var dx = ((i + .5) / CW - x) / (r * 2.6), dy = ((j + .5) / CH - y) / (r * AR), f = Math.exp(-(dx * dx + dy * dy) * 1.4) * a; coat[j * CW + i] = Math.min(1, coat[j * CW + i] + f); } } }
    function coated(x, y) { return coat[Math.min(CH - 1, Math.max(0, y * CH | 0)) * CW + Math.min(CW - 1, Math.max(0, x * CW | 0))]; }
    function lay(x, y, r, a) { que.push([x, y, r, a]); mark(x, y, r, a * .55); busy = T + 5; }
    function size() {
      var w = stage.clientWidth, h = stage.clientHeight, r = Math.min(small ? 1.75 : 1.5, window.devicePixelRatio || 1); if (!w || !h) { return; }
      W = w; H = h; cv.width = Math.round(w * r); cv.height = Math.round(h * r);
      var a = w / h, sx = 1, sy = 1; if (a > AR) { sy = AR / a; } else { sx = a / AR; } fit = [sx, sy, (1 - sx) * (small ? 1 : .35), (1 - sy) * .5];
    }
    function bind(P) { g.useProgram(P.P); g.uniform1i(P.s, 0); g.uniform1i(P.d, 1); if (P.w !== undefined) { g.uniform1i(P.w, 2); } g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, tD); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, tW); g.activeTexture(g.TEXTURE0); }
    function flat() { g.bindBuffer(g.ARRAY_BUFFER, quad); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.vertexAttribDivisor(0, 0); }
    function sim(n, dt) {
      g.disable(g.BLEND); bind(pS); flat(); g.viewport(0, 0, SW, SH); g.uniform2f(pS.px, 1 / SW, 1 / SH); g.uniform2f(pS.k, +stage.getAttribute("data-fan") || 0, +stage.getAttribute("data-tilt") || 0); g.uniform1f(pS.dt, dt);
      for (var i = 0; i < n; i++) { var b = new Float32Array(16); for (var k = 0; k < 4 && que.length; k++) { b.set(que.shift(), k * 4); } g.uniform4fv(pS.b, b); g.bindFramebuffer(g.FRAMEBUFFER, B.f); g.bindTexture(g.TEXTURE_2D, A.t); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); var t = A; A = B; B = t; }
    }
    function look(P) { g.uniform4fv(P.fit, fit); g.uniform4fv(P.tone, have); g.uniform2f(P.px, 1 / dry.width, 1 / dry.height); g.bindTexture(g.TEXTURE_2D, A.t); }
    function draw() {
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, cv.width, cv.height); bind(pD); flat(); look(pD); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      if (drops.length) {
        var a = new Float32Array(drops.length * 6); drops.forEach(function (d, i) { a.set([d.x, d.y, d.r * d.s, d.r, 1 + d.v * 1.2, d.o], i * 6); a[i * 6 + 3] = 0; });
        g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); bind(pR); look(pR); g.uniform1f(pR.ar, AR); flat();
        g.bindBuffer(g.ARRAY_BUFFER, inst); g.bufferData(g.ARRAY_BUFFER, a, g.DYNAMIC_DRAW); g.enableVertexAttribArray(la); g.vertexAttribPointer(la, 4, g.FLOAT, false, 24, 0); g.vertexAttribDivisor(la, 1); g.enableVertexAttribArray(le); g.vertexAttribPointer(le, 2, g.FLOAT, false, 24, 16); g.vertexAttribDivisor(le, 1);
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, drops.length); g.disableVertexAttribArray(la); g.disableVertexAttribArray(le);
      }
    }
    /* a run of stain laid along one log, right to left */
    function run(row, t0, to, dur) { plan.push({ y: LOGS[row], t: t0, d: dur, a: 1.02, b: to, k: 0 }); }
    function runs(dt) {
      plan = plan.filter(function (p) {
        var e = (T - p.t) / p.d; if (e < 0) { return true; } e = Math.min(1, e); var x = p.a + (p.b - p.a) * (1 - Math.pow(1 - e, 1.7)), y = p.y + Math.sin(e * 9 + p.y * 20) * .012, n = 0;
        while (p.k > x && n < 7) { p.k -= .011; lay(p.k, y + (n % 3 - 1) * .095, small ? .085 : .050, .34); n++; } if (!p.k) { p.k = p.a; } return e < 1 || p.k > x; });
    }
    function rain(dt) {
      if (T < rainTill && T > nextDrop && drops.length < (small ? 22 : 34)) {
        nextDrop = T + .10 + Math.random() * .26; var big = Math.random() < .3; drops.push({ x: X0 + Math.random() * (1 - X0 - .02), y: .06 + Math.random() * .9, r: (big ? .0125 : .0055 + Math.random() * .005) * (small ? 1.55 : 1), s: 2.2, v: 0, o: 0, a: 0, h: .4 + Math.random() * 2, big: big });
      }
      for (var i = drops.length - 1; i >= 0; i--) {
        var d = drops[i]; d.a += dt;
        if (d.s > 1) { d.s = Math.max(1, d.s - dt * 9); d.o = Math.min(1, d.o + dt * 7); if (d.s === 1 && coated(d.x, d.y) < .34) { que.push([d.x, d.y, -d.r * 1.7, .95]); busy = Math.max(busy, T + 3); drops.splice(i, 1); } continue; }
        if (d.big && d.a > d.h) { d.v += ((.10 + .10 * Math.sin(d.a * 5 + d.h)) - d.v) * Math.min(1, dt * 2.4); d.y -= d.v * dt; d.x += Math.sin(d.a * 3 + d.h * 9) * .0011 * d.v; if (coated(d.x, d.y) < .3) { que.push([d.x, d.y, -d.r * 1.5, .8]); drops.splice(i, 1); continue; } }
        if (d.y < -.05) { drops.splice(i, 1); continue; }
        for (var j = drops.length - 1; j >= 0; j--) { if (j === i) { continue; } var q = drops[j]; if (q.s === 1 && d.r >= q.r && Math.hypot(d.x - q.x, (d.y - q.y) / AR) < (d.r + q.r) * .82) { d.r = Math.min(.019 * (small ? 1.5 : 1), Math.cbrt(d.r * d.r * d.r + q.r * q.r * q.r)); if (d.r > .012) { d.big = true; } drops.splice(j, 1); if (j < i) { i--; } } }
      }
    }
    function frame(t) {
      raf = 0; if (!seen || document.hidden) { return; } var dt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t; T += dt;
      runs(dt); rain(dt); var drift = 0; for (var i = 0; i < 4; i++) { var d = (want[i] - have[i]) * Math.min(1, dt * 3.5); have[i] += d; drift += Math.abs(d); }
      if (T < busy || que.length) { sim(4, Math.min(1.6, dt * 60)); } draw();
      if (T < busy + 1 || plan.length || T < rainTill || drift > .0005 || que.length || drops.some(function (d) { return d.big; })) { raf = requestAnimationFrame(frame); }
    }
    function go() { if (!raf && !calm) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function still1() { for (var i = 0; i < 3; i++) { for (var x = 1.02; x > (small ? .46 : .70) + i * .05; x -= .011) { for (var k = -1; k < 2; k++) { lay(x, LOGS[i] + k * .095, small ? .085 : .050, .34); } } } sim(Math.ceil(que.length / 4), 1.4); var left = 16; (function soak() { sim(10, 1.4); draw(); if (left--) { setTimeout(soak, 30); } })(); have = want.slice(); [[.86, .72], [.80, .55], [.91, .42], [.75, .36], [.95, .83], [.88, .22], [.82, .81]].forEach(function (p, i) { drops.push({ x: p[0], y: p[1], r: (.008 + (i % 3) * .003) * (small ? 1.5 : 1), s: 1, v: 0, o: 1 }); }); draw(); }
    size(); draw(); cv.classList.add("on");
    if (calm) { still1(); api = { refill: function () { have = want.slice(); draw(); } }; }
    else {
      run(1, .10, small ? .50 : .74, 2.1); run(0, .55, small ? .60 : .82, 2.1); run(2, .9, small ? .55 : .78, 2.0); rainTill = 15; nextDrop = 3.1; go();
      api = { refill: function () { plan = []; [1, 0, 2].forEach(function (r, i) { run(r, T + i * .12, small ? .05 : .48, 1.15); }); rainTill = T + 9; nextDrop = T + 1.6; go(); } };
    }
    var prev = null;
    function at(e) { var r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * fit[0] + fit[2], (1 - (e.clientY - r.top) / r.height) * fit[1] + fit[3]]; }
    function spread(e) {
      var p = at(e); if (p[0] < X0 - .06) { prev = null; return; } if (!touched) { touched = true; if (hint) { hint.classList.add("off"); } }
      var q = prev || p, L = Math.hypot(p[0] - q[0], (p[1] - q[1]) / AR), n = Math.min(24, Math.max(1, Math.ceil(L / .012))); for (var i = 1; i <= n; i++) { lay(q[0] + (p[0] - q[0]) * i / n, q[1] + (p[1] - q[1]) * i / n, small ? .055 : .034, .30); } prev = p;
      swept += L; if (swept > .5) { swept = 0; rainTill = Math.max(rainTill, T + 4); } if (calm) { sim(24, 1.4); draw(); } else { go(); }
    }
    hero.addEventListener("pointerdown", function (e) { if (e.target.closest("a,button")) { return; } prev = null; spread(e); });
    hero.addEventListener("pointermove", function (e) { if (e.target.closest("a,button")) { prev = null; return; } if (e.pointerType === "mouse" || e.buttons || e.pressure) { spread(e); } });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { hero.addEventListener(n, function () { prev = null; }); });
    addEventListener("resize", function () { size(); draw(); go(); }); document.addEventListener("visibilitychange", go);
    if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (seen) { go(); } }, { threshold: .02 }).observe(stage); }
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); plain(); seen = false; });
  }
  Promise.all([load(still.currentSrc || base + "-dry.webp"), load(base + "-stain.webp")]).then(function (r) { try { start(r[0], r[1]); } catch (e) { plain(); } }, function () { /* the still picture stays */ });
})();
