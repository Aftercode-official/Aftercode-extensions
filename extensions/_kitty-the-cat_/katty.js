// Name: Katty
// ID: katty
// Description: Katty - a gray cat AI that chats and builds blocks in your sprite (server pass: kittymeow16091)
// By: _Kitty-the-cat_ <https://scratch.mit.edu/users/_kitty-the-cat_/>
// License: MIT
(function (Scratch) {
  "use strict";

  if (!Scratch.extensions.unsandboxed) {
    throw new Error("Katty cần Unsandboxed mode!");
  }

  // Đổi thành link Render của bạn, không có dấu / ở cuối
  const SERVER = "https://meow-scratch-help.onrender.com";
  const CAT_ICON =
    "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MCA0MCI+PHBhdGggZmlsbD0iI2I5YmVjNSIgZD0iTTYgMTcgOCA0bDkgN2g2bDktNyAyIDEzYzIgMyAyIDYgMiA4IDAgOC03IDEyLTE2IDEyUzQgMzMgNCAyNWMwLTIgMC01IDItOHoiLz48cGF0aCBmaWxsPSIjZThhN2IwIiBkPSJtOS41IDkgNSA0LTYgM3ptMjEgMC01IDQgNiAzeiIvPjxwYXRoIHN0cm9rZT0iIzZiNzA3OCIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIGQ9Ik0yMCAxM3Y0TTE1LjUgMTMuNWwxIDNNMjQuNSAxMy41bC0xIDMiLz48ZyBmaWxsPSIjZjVkNTQ3Ij48ZWxsaXBzZSBjeD0iMTQiIGN5PSIyMyIgcng9IjMiIHJ5PSIzLjMiLz48ZWxsaXBzZSBjeD0iMjYiIGN5PSIyMyIgcng9IjMiIHJ5PSIzLjMiLz48L2c+PGcgZmlsbD0iIzIyMiI+PGVsbGlwc2UgY3g9IjE0IiBjeT0iMjMiIHJ4PSIxLjEiIHJ5PSIyLjYiLz48ZWxsaXBzZSBjeD0iMjYiIGN5PSIyMyIgcng9IjEuMSIgcnk9IjIuNiIvPjwvZz48cGF0aCBmaWxsPSIjZThhN2IwIiBkPSJNMTcuOCAyOGg0LjRMMjAgMzAuNXoiLz48cGF0aCBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iMSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBkPSJNMiAyNmw5IDJNMyAzMmw4LTJNMzggMjZsLTkgMk0zNyAzMmwtOC0yIi8+PC9zdmc+";

  // ===== NGÔN NGỮ RÚT GỌN <-> BLOCK SCRATCH (chạy cục bộ, không tốn token) =====
  // n=số, s=chữ, b=điều kiện, c=thân lệnh, v=biến, k/e=field, K/T/C/B=menu
  const SPEC = {
    flag: "event_whenflagclicked",
    onkey: "event_whenkeypressed KEY_OPTION:k",
    onclick: "event_whenthisspriteclicked",
    onmsg: "event_whenbroadcastreceived BROADCAST_OPTION:e",
    onclone: "control_start_as_clone",
    send: "event_broadcast BROADCAST_INPUT:B",
    sendwait: "event_broadcastandwait BROADCAST_INPUT:B",
    move: "motion_movesteps STEPS:n",
    right: "motion_turnright DEGREES:n",
    left: "motion_turnleft DEGREES:n",
    goto: "motion_gotoxy X:n Y:n",
    glide: "motion_glidesecstoxy SECS:n X:n Y:n",
    point: "motion_pointindirection DIRECTION:n",
    chx: "motion_changexby DX:n",
    chy: "motion_changeyby DY:n",
    setx: "motion_setx X:n",
    sety: "motion_sety Y:n",
    bounce: "motion_ifonedgebounce",
    say: "looks_say MESSAGE:s",
    sayfor: "looks_sayforsecs MESSAGE:s SECS:n",
    show: "looks_show",
    hide: "looks_hide",
    costume: "looks_nextcostume",
    cheffect: "looks_changeeffectby EFFECT:f CHANGE:n",
    seteffect: "looks_seteffectto EFFECT:f VALUE:n",
    cleareffects: "looks_cleargraphiceffects",
    size: "looks_setsizeto SIZE:n",
    chsize: "looks_changesizeby CHANGE:n",
    wait: "control_wait DURATION:n",
    repeat: "control_repeat TIMES:n SUBSTACK:c",
    forever: "control_forever SUBSTACK:c",
    if: "control_if CONDITION:b SUBSTACK:c",
    ifelse: "control_if_else CONDITION:b SUBSTACK:c SUBSTACK2:c",
    until: "control_repeat_until CONDITION:b SUBSTACK:c",
    waituntil: "control_wait_until CONDITION:b",
    clone: "control_create_clone_of CLONE_OPTION:C",
    delclone: "control_delete_this_clone",
    ask: "sensing_askandwait QUESTION:s",
    set: "data_setvariableto VARIABLE:v VALUE:s",
    change: "data_changevariableby VARIABLE:v VALUE:n",
    goto2: "motion_goto TO:G",
    glideto: "motion_glideto SECS:n TO:D",
    towards: "motion_pointtowards TOWARDS:P",
    rotstyle: "motion_setrotationstyle STYLE:k",
    direction: "motion_direction",
    think: "looks_think MESSAGE:s",
    thinkfor: "looks_thinkforsecs MESSAGE:s SECS:n",
    costumeto: "looks_switchcostumeto COSTUME:O",
    backdrop: "looks_switchbackdropto BACKDROP:R",
    nextbackdrop: "looks_nextbackdrop",
    layer: "looks_gotofrontback FRONT_BACK:k",
    golayer: "looks_goforwardbackwardlayers FORWARD_BACKWARD:k NUM:n",
    costumeinfo: "looks_costumenumbername NUMBER_NAME:k",
    backdropinfo: "looks_backdropnumbername NUMBER_NAME:k",
    mysize: "looks_size",
    play: "sound_play SOUND_MENU:S",
    playdone: "sound_playuntildone SOUND_MENU:S",
    stopsounds: "sound_stopallsounds",
    chsound: "sound_changeeffectby EFFECT:f VALUE:n",
    setsound: "sound_seteffectto EFFECT:f VALUE:n",
    clearsound: "sound_cleareffects",
    chvolume: "sound_changevolumeby VOLUME:n",
    setvolume: "sound_setvolumeto VOLUME:n",
    volume: "sound_volume",
    onbackdrop: "event_whenbackdropswitchesto BACKDROP:k",
    ongreater: "event_whengreaterthan WHENGREATERTHANMENU:f VALUE:n",
    stop: "control_stop STOP_OPTION:k",
    touchcolor: "sensing_touchingcolor COLOR:H",
    colortouch: "sensing_coloristouchingcolor COLOR:H COLOR2:H",
    distance: "sensing_distanceto DISTANCETOMENU:U",
    dragmode: "sensing_setdragmode DRAG_MODE:k",
    loudness: "sensing_loudness",
    days2000: "sensing_dayssince2000",
    username: "sensing_username",
    of: "sensing_of PROPERTY:k OBJECT:J",
    letter: "operator_letter_of LETTER:n STRING:s",
    length: "operator_length STRING:s",
    contains: "operator_contains STRING1:s STRING2:s",
    round: "operator_round NUM:n",
    math: "operator_mathop OPERATOR:k NUM:n",
    showvar: "data_showvariable VARIABLE:v",
    hidevar: "data_hidevariable VARIABLE:v",
    add: "data_addtolist ITEM:s LIST:l",
    del: "data_deleteoflist INDEX:n LIST:l",
    delall: "data_deletealloflist LIST:l",
    insert: "data_insertatlist ITEM:s INDEX:n LIST:l",
    replace: "data_replaceitemoflist INDEX:n LIST:l ITEM:s",
    item: "data_itemoflist INDEX:n LIST:l",
    itemnum: "data_itemnumoflist ITEM:s LIST:l",
    listlen: "data_lengthoflist LIST:l",
    listhas: "data_listcontainsitem LIST:l ITEM:s",
    showlist: "data_showlist LIST:l",
    hidelist: "data_hidelist LIST:l",
    penclear: "pen_clear",
    stamp: "pen_stamp",
    pendown: "pen_penDown",
    penup: "pen_penUp",
    pencolor: "pen_setPenColorToColor COLOR:H",
    chpen: "pen_changePenColorParamBy COLOR_PARAM:Q VALUE:n",
    setpen: "pen_setPenColorParamTo COLOR_PARAM:Q VALUE:n",
    pensize: "pen_setPenSizeTo SIZE:n",
    chpensize: "pen_changePenSizeBy SIZE:n",
    // biểu thức
    touching: "sensing_touchingobject TOUCHINGOBJECTMENU:T",
    key: "sensing_keypressed KEY_OPTION:K",
    mousedown: "sensing_mousedown",
    mousex: "sensing_mousex",
    mousey: "sensing_mousey",
    answer: "sensing_answer",
    timer: "sensing_timer",
    resettimer: "sensing_resettimer",
    x: "motion_xposition",
    y: "motion_yposition",
    "+": "operator_add NUM1:n NUM2:n",
    "-": "operator_subtract NUM1:n NUM2:n",
    "*": "operator_multiply NUM1:n NUM2:n",
    "/": "operator_divide NUM1:n NUM2:n",
    mod: "operator_mod NUM1:n NUM2:n",
    random: "operator_random FROM:n TO:n",
    ">": "operator_gt OPERAND1:s OPERAND2:s",
    "<": "operator_lt OPERAND1:s OPERAND2:s",
    "=": "operator_equals OPERAND1:s OPERAND2:s",
    and: "operator_and OPERAND1:b OPERAND2:b",
    or: "operator_or OPERAND1:b OPERAND2:b",
    not: "operator_not OPERAND:b",
    join: "operator_join STRING1:s STRING2:s",
  };
  const MENUS = {
    K: ["sensing_keyoptions", "KEY_OPTION"],
    T: ["sensing_touchingobjectmenu", "TOUCHINGOBJECTMENU"],
    C: ["control_create_clone_of_menu", "CLONE_OPTION"],
    B: ["event_broadcast_menu", "BROADCAST_OPTION"],
    G: ["motion_goto_menu", "TO"],
    D: ["motion_glideto_menu", "TO"],
    P: ["motion_pointtowards_menu", "TOWARDS"],
    O: ["looks_costume", "COSTUME"],
    R: ["looks_backdrops", "BACKDROP"],
    S: ["sound_sounds_menu", "SOUND_MENU"],
    U: ["sensing_distancetomenu", "DISTANCETOMENU"],
    J: ["sensing_of_object_menu", "OBJECT"],
    Q: ["pen_menu_colorParam", "colorParam"],
    H: ["colour_picker", "COLOUR"],
  };
  const ALIAS = {
    edge: "_edge_",
    mouse: "_mouse_",
    myself: "_myself_",
    random: "_random_",
    stage: "_stage_",
  };
  const HATS = [
    "flag",
    "onkey",
    "onclick",
    "onmsg",
    "onclone",
    "onbackdrop",
    "ongreater",
    "define",
    "define!",
  ];
  const DEF = {};
  for (const [name, text] of Object.entries(SPEC)) {
    const [opcode, ...args] = text.split(" ");
    DEF[name] = { name, opcode, args: args.map((a) => a.split(":")) };
  }
  // (year) (month) (date)... đều là block "current", khác nhau ở menu
  const CURRENT = {
    year: "YEAR",
    month: "MONTH",
    date: "DATE",
    weekday: "DAYOFWEEK",
    hour: "HOUR",
    minute: "MINUTE",
    second: "SECOND",
    day: "DATE",
  };
  for (const [name, value] of Object.entries(CURRENT)) {
    DEF[name] = {
      name,
      opcode: "sensing_current",
      args: [],
      preset: { CURRENTMENU: value },
    };
  }
  DEF.mouse = DEF.mousedown; // AI hay viết (mouse)
  // Danh sách đầy đủ, sinh từ SPEC nên luôn khớp bộ chuyển đổi
  const blockList = () =>
    Object.entries(DEF)
      .filter(
        ([key, d]) => key === d.name && key !== "define" && key !== "call"
      )
      .map(([key, d]) =>
        [key, ...d.args.filter((a) => a[1] !== "c").map((a) => a[1])].join(" ")
      )
      .join("; ") +
    '; define "name" $a ?cond (indented body); call "name" values';
  // Khối của tôi: số tham số thay đổi nên xử lý riêng
  DEF.define = { name: "define", opcode: "procedures_definition", args: [] };
  DEF.call = { name: "call", opcode: "procedures_call", args: [] };
  const isArg = (opcode) => /^argument_reporter_/.test(opcode);
  const procName = (proccode) =>
    proccode
      .replace(/%[sbn]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  // Các khối của tôi đã có trong sprite
  function procedures(target) {
    const found = new Map();
    for (const id of target.blocks?.getScripts() || []) {
      const top = target.blocks.getBlock(id);
      if (top?.opcode !== "procedures_definition") continue;
      const m = target.blocks.getBlock(top.inputs.custom_block.block).mutation;
      found.set(procName(m.proccode), {
        proccode: m.proccode,
        ids: JSON.parse(m.argumentids),
        names: JSON.parse(m.argumentnames),
        warp: String(m.warp),
      });
    }
    return found;
  }
  const mutation = (data) => ({ tagName: "mutation", children: [], ...data });
  const uid = () => "tw" + Math.random().toString(36).slice(2, 12);

  // "a b" | $bien | ${tên có dấu cách} | ( ) | từ thường
  const lex = (line) =>
    line.match(/"(?:\\.|[^"\\])*"|\$\{[^}]*\}|[()]|[^\s()"]+/g) || [];

  // AI hay viết kiểu (a = b): tự đổi sang (= a b)
  const INFIX = [
    "+",
    "-",
    "*",
    "/",
    "mod",
    "=",
    "==",
    "!=",
    ">",
    "<",
    ">=",
    "<=",
    "and",
    "or",
  ];
  function readInfix(tokens) {
    const operand = () => {
      const bare = DEF[tokens[0]];
      if (bare && !bare.args.length) {
        tokens.shift();
        return { def: bare, args: [] };
      }
      return readExpr(tokens);
    };
    const a = operand();
    let op = tokens.shift();
    const b = operand();
    if (tokens.shift() !== ")") throw new Error("thiếu )");
    const negate = { "!=": "=", ">=": "<", "<=": ">" }[op];
    if (negate)
      return { def: DEF.not, args: [{ def: DEF[negate], args: [a, b] }] };
    if (op === "==") op = "=";
    return { def: DEF[op], args: [a, b] };
  }

  // Bù dấu ) bị thiếu hoặc bỏ dấu ) thừa ở cuối dòng
  function balance(tokens) {
    let open =
      tokens.filter((t) => t === "(").length -
      tokens.filter((t) => t === ")").length;
    for (; open > 0; open--) tokens.push(")");
    for (; open < 0 && tokens[tokens.length - 1] === ")"; open++) tokens.pop();
    return tokens;
  }

  // Khối giá trị không tham số: AI viết thiếu ngoặc (mousex) vẫn nhận ra. Muốn là chữ thì đặt trong ""
  const BARE = [
    "mousex",
    "mousey",
    "mousedown",
    "x",
    "y",
    "direction",
    "answer",
    "timer",
    "loudness",
    "days2000",
    "username",
    "mysize",
    "volume",
    "year",
    "month",
    "date",
    "day",
    "weekday",
    "hour",
    "minute",
    "second",
  ];

  function readExpr(tokens) {
    const t = tokens.shift();
    if (t === undefined) throw new Error("thiếu tham số");
    if (t === "(") {
      // toán tử đứng giữa: từ thứ hai là phép tính, hoặc sau cụm (...) là phép tính
      let depth = 0,
        i = 0;
      do {
        if (tokens[i] === "(") depth++;
        if (tokens[i] === ")") depth--;
        i++;
      } while (depth > 0 && i < tokens.length);
      if (
        !(DEF[tokens[0]] && DEF[tokens[0]].args.length) &&
        INFIX.includes(tokens[i])
      )
        return readInfix(tokens);
      // ($tên) = chính biến / tham số đó
      if (tokens[0]?.[0] === "$" && tokens[1] === ")")
        return readExpr(tokens.splice(0, 2));
      const op = tokens.shift();
      const def = DEF[op];
      if (!def) throw new Error("không biết phép " + op);
      const args = def.args.map(() => readExpr(tokens));
      if (tokens.shift() !== ")") throw new Error("thiếu )");
      return { def, args };
    }
    if (t === ")") throw new Error("thiếu tham số");
    if (t[0] === "$") return { variable: t.replace(/^\$\{?|\}$/g, "") };
    if (BARE.includes(t)) return { value: t, bare: DEF[t] };
    return { value: t[0] === '"' ? t.slice(1, -1).replace(/\\(.)/g, "$1") : t };
  }

  // Dòng + thụt lề -> cây lệnh. Dòng trống hoặc "#n" bắt đầu script mới.
  function parse(source) {
    const scripts = [];
    let script = null,
      stack = [],
      pending = null;
    const flat = !/^[ \t]+\S/m.test(source); // code không thụt lề thì dựa vào "end"
    source.split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (line.startsWith("```")) return;
      if (/^end$/i.test(line)) {
        if (flat) stack.pop();
        return;
      }
      if (!line) {
        script = null;
        return;
      }
      const mark = line.match(/^#(\d+)$/);
      if (mark) {
        script = null;
        pending = Number(mark[1]);
        return;
      }
      const indent = raw.match(/^\s*/)[0].replace(/\t/g, "  ").length;
      try {
        const tokens = balance(lex(line));
        const name = tokens.shift();
        if (name === "else") {
          while (stack.length && stack[stack.length - 1].indent > indent)
            stack.pop();
          const top = stack[stack.length - 1];
          if (!script || !top || top.node.def.name !== "if")
            throw new Error("else không có if");
          top.node.def = DEF.ifelse;
          top.node.bodies.push([]);
          return;
        }
        const def = DEF[name === "define!" ? "define" : name];
        if (!def) throw new Error("không biết lệnh " + name);
        const node = { def, bodies: [], args: [] };
        if (def === DEF.define || def === DEF.call) {
          node.proc = readExpr(tokens).value;
          if (!node.proc) throw new Error("thiếu tên khối");
          node.proc = procName(node.proc);
        }
        if (def === DEF.define) {
          node.warp = String(name === "define!");
          node.params = tokens.splice(0).map((t) => ({
            name: t.replace(/^\??\$?\{?|\}$/g, ""),
            type: t[0] === "?" ? "b" : "s",
          }));
          node.bodies.push([]);
        } else if (def === DEF.call) {
          while (tokens.length) node.args.push(readExpr(tokens));
        } else {
          node.args = def.args
            .filter((a) => a[1] !== "c")
            .map(() => readExpr(tokens));
        }
        if (tokens.length) throw new Error("thừa tham số");
        if (def.args.some((a) => a[1] === "c")) node.bodies.push([]);
        if (!script || HATS.includes(name)) {
          script = { replaces: pending, nodes: [] };
          pending = null;
          scripts.push(script);
          stack = [];
        }
        while (
          !flat &&
          stack.length &&
          stack[stack.length - 1].indent >= indent
        )
          stack.pop();
        const parent = stack[stack.length - 1];
        (parent
          ? parent.node.bodies[parent.node.bodies.length - 1]
          : script.nodes
        ).push(node);
        if (node.bodies.length) stack.push({ indent, node });
      } catch (error) {
        throw new Error(
          "Dòng " + (i + 1) + ' "' + line + '": ' + error.message
        );
      }
    });
    // thân khối tự tạo nối tiếp bên dưới khối định nghĩa
    for (const s of scripts) {
      const head = s.nodes[0];
      if (head.def === DEF.define) s.nodes.splice(1, 0, ...head.bodies[0]);
    }
    return scripts;
  }

  // Cây lệnh -> block scratch-vm. Biến mới chỉ tạo khi cả chương trình hợp lệ.
  function compile(source, vm, target) {
    const stage = vm.runtime.getTargetForStage();
    const newVars = new Map();
    const variable = (name, type) => {
      const owner = type ? stage : target;
      const found = owner.lookupVariableByNameAndType(name, type);
      const key = type + "|" + name;
      if (found) return { id: found.id, value: name, variableType: type };
      if (!newVars.has(key)) newVars.set(key, { owner, id: uid(), name, type });
      return { id: newVars.get(key).id, value: name, variableType: type };
    };
    const blocks = [];
    const add = (opcode, parent, shadow = false) => {
      const b = {
        id: uid(),
        opcode,
        parent,
        next: null,
        inputs: {},
        fields: {},
        shadow,
        topLevel: !parent,
      };
      blocks.push(b);
      return b;
    };
    const field = (b, name, data) => {
      b.fields[name] = { name, ...data };
    };

    const procs = procedures(target);
    let params = new Map(); // tham số của khối đang định nghĩa

    // Đặt một giá trị vào ô, shadow là giá trị nền của ô
    function plug(b, key, e, shadow, boolean) {
      if (e.bare) e = { def: e.bare, args: [] };
      let child = shadow;
      if (e.def) {
        const r = add(e.def.opcode, b.id);
        fill(r, e);
        child = r.id;
      } else if (e.variable !== undefined && params.has(e.variable)) {
        const kind =
          params.get(e.variable) === "b" ? "boolean" : "string_number";
        const r = add("argument_reporter_" + kind, b.id);
        field(r, "VALUE", { value: e.variable });
        child = r.id;
      } else if (e.variable !== undefined) {
        const r = add("data_variable", b.id);
        field(r, "VARIABLE", variable(e.variable, ""));
        child = r.id;
      } else if (boolean) {
        throw new Error("cần điều kiện dạng (...)");
      }
      b.inputs[key] = { name: key, block: child, shadow };
    }

    function define(b, node) {
      const info = procs.get(node.proc);
      const proto = add("procedures_prototype", b.id, true);
      node.params.forEach((p, i) => {
        const kind = p.type === "b" ? "boolean" : "string_number";
        const r = add("argument_reporter_" + kind, proto.id, true);
        field(r, "VALUE", { value: p.name });
        proto.inputs[info.ids[i]] = {
          name: info.ids[i],
          block: r.id,
          shadow: r.id,
        };
      });
      proto.mutation = mutation({
        proccode: info.proccode,
        argumentids: JSON.stringify(info.ids),
        argumentnames: JSON.stringify(info.names),
        warp: info.warp,
        argumentdefaults: JSON.stringify(
          node.params.map((p) => (p.type === "b" ? "false" : ""))
        ),
      });
      b.inputs.custom_block = {
        name: "custom_block",
        block: proto.id,
        shadow: proto.id,
      };
    }

    function call(b, node) {
      const info = procs.get(node.proc);
      if (!info) throw new Error("chưa định nghĩa khối " + node.proc);
      const types = info.proccode.match(/%[sbn]/g) || [];
      if (types.length !== node.args.length)
        throw new Error(
          "khối " + node.proc + " cần " + types.length + " tham số"
        );
      node.args.forEach((e, i) => {
        let shadow = null;
        if (types[i] !== "%b") {
          const s = add("text", b.id, true);
          field(s, "TEXT", { value: e.bare ? "" : (e.value ?? "") });
          shadow = s.id;
        }
        plug(b, info.ids[i], e, shadow, types[i] === "%b");
      });
      b.mutation = mutation({
        proccode: info.proccode,
        argumentids: JSON.stringify(info.ids),
        warp: info.warp,
      });
    }

    function fill(b, node) {
      if (node.def === DEF.define) return define(b, node);
      if (node.def === DEF.call) return call(b, node);
      let i = 0,
        body = 0;
      for (const [name, value] of Object.entries(node.def.preset || {}))
        field(b, name, { value });
      for (const [name, kind] of node.def.args) {
        if (kind === "c") {
          const first = chain(node.bodies[body++] || [], b.id);
          if (first) b.inputs[name] = { name, block: first, shadow: null };
          continue;
        }
        const e = node.args[i++];
        if (kind === "v") {
          field(b, name, variable(e.variable ?? e.value, ""));
        } else if (kind === "l") {
          field(b, name, variable(e.variable ?? e.value, "list"));
        } else if (kind === "f") {
          field(b, name, { value: String(e.value).toUpperCase() });
        } else if (kind === "k") {
          field(b, name, { value: e.value });
        } else if (kind === "e") {
          field(b, name, variable(e.value, "broadcast_msg"));
        } else {
          let shadow = null;
          if (MENUS[kind]) {
            const [opcode, fieldName] = MENUS[kind];
            const s = add(opcode, b.id, true);
            const text = e.value ?? (kind === "B" ? "message1" : "");
            field(
              s,
              fieldName,
              kind === "B"
                ? variable(text, "broadcast_msg")
                : { value: ALIAS[text] || text }
            );
            shadow = s.id;
          } else if (kind === "n" || kind === "s") {
            const s = add(kind === "n" ? "math_number" : "text", b.id, true);
            field(s, kind === "n" ? "NUM" : "TEXT", {
              value: e.bare ? "" : (e.value ?? ""),
            });
            shadow = s.id;
          }
          plug(b, name, e, shadow, kind === "b");
        }
      }
    }

    function chain(nodes, parent) {
      let first = null,
        prev = null;
      for (const node of nodes) {
        const b = add(node.def.opcode, prev ? prev.id : parent);
        fill(b, node);
        if (b.opcode === "control_stop") {
          b.mutation = {
            tagName: "mutation",
            children: [],
            hasnext: String(
              b.fields.STOP_OPTION.value === "other scripts in sprite"
            ),
          };
        }
        if (prev) prev.next = b.id;
        else first = b.id;
        prev = b;
      }
      return first;
    }

    const replaces = [];
    const scripts = parse(source);
    // đăng ký mọi khối tự tạo trước, để gọi được dù định nghĩa nằm sau
    for (const {
      nodes: [head],
    } of scripts) {
      if (head.def !== DEF.define) continue;
      const old = procs.get(head.proc);
      const same = old && old.names.length === head.params.length; // giữ id để lệnh gọi cũ vẫn chạy
      procs.set(head.proc, {
        proccode: same
          ? old.proccode
          : [
              head.proc.replace(/%/g, ""),
              ...head.params.map((p) => "%" + p.type),
            ].join(" "),
        ids: same ? old.ids : head.params.map(uid),
        names: head.params.map((p) => p.name),
        warp: head.warp,
      });
    }
    scripts.forEach((script, i) => {
      const head = script.nodes[0];
      params = new Map(
        head.def === DEF.define ? head.params.map((p) => [p.name, p.type]) : []
      );
      const first = chain(script.nodes, null);
      const top = blocks.find((b) => b.id === first);
      top.x = 40 + i * 320;
      top.y = 40;
      if (script.replaces) replaces.push(script.replaces);
    });
    return { blocks, replaces, newVars: [...newVars.values()] };
  }

  // Block -> dạng rút gọn, để AI sửa. Gặp block lạ thì không gửi script đó.
  function decompile(target, topId) {
    const get = (id) => target.blocks.getBlock(id);
    const names = {};
    for (const d of Object.values(DEF)) names[d.opcode] = d;
    const quote = (v) =>
      /^-?\d+(\.\d+)?$/.test(v) ? v : JSON.stringify(String(v));
    const varRef = (n) => (/\s|[()"]/.test(n) ? "${" + n + "}" : "$" + n);
    const lines = [];

    function expr(b, def) {
      if (isArg(b.opcode)) return varRef(b.fields.VALUE.value);
      if (b.opcode === "sensing_current") {
        const value = String(b.fields.CURRENTMENU.value).toUpperCase();
        return (
          "(" + Object.keys(CURRENT).find((k) => CURRENT[k] === value) + ")"
        );
      }
      if (b.opcode === "data_variable") return varRef(b.fields.VARIABLE.value);
      return "(" + [def.name, ...args(b, def)].join(" ") + ")";
    }
    function args(b, def) {
      return def.args
        .filter((a) => a[1] !== "c")
        .map(([name, kind]) => {
          if (kind === "v" || kind === "l") return varRef(b.fields[name].value);
          if (kind === "f") return b.fields[name].value.toLowerCase();
          if (kind === "k" || kind === "e") return quote(b.fields[name].value);
          const child = get(b.inputs[name]?.block);
          if (!child) throw new Error("ô trống");
          if (
            child.opcode === "math_number" ||
            child.opcode === "math_integer" ||
            child.opcode === "math_whole_number" ||
            child.opcode === "math_positive_number" ||
            child.opcode === "math_angle"
          )
            return quote(child.fields.NUM.value);
          if (child.opcode === "text") return quote(child.fields.TEXT.value);
          if (MENUS[kind] && child.opcode === MENUS[kind][0]) {
            const v = child.fields[MENUS[kind][1]].value;
            return quote(Object.keys(ALIAS).find((k) => ALIAS[k] === v) || v);
          }
          if (
            child.opcode !== "data_variable" &&
            !isArg(child.opcode) &&
            !names[child.opcode]
          )
            throw new Error("block lạ");
          return expr(child, names[child.opcode]);
        });
    }
    function walk(id, depth) {
      for (let b = get(id); b; b = get(b.next)) {
        const def = names[b.opcode];
        if (!def) throw new Error("block lạ");
        const pad = " ".repeat(depth);
        if (def === DEF.define) {
          const m = get(b.inputs.custom_block.block).mutation;
          const types = m.proccode.match(/%[sbn]/g) || [];
          const list = JSON.parse(m.argumentnames).map((n, i) =>
            types[i] === "%b" ? "?" + n : varRef(n)
          );
          lines.push(
            [
              String(m.warp) === "true" ? "define!" : "define",
              JSON.stringify(procName(m.proccode)),
              ...list,
            ].join(" ")
          );
          walk(b.next, 1);
          return;
        }
        if (def === DEF.call) {
          const values = JSON.parse(b.mutation.argumentids).map((id) => {
            const child = get(b.inputs[id]?.block);
            if (!child) throw new Error("ô trống");
            if (child.opcode === "text") return quote(child.fields.TEXT.value);
            if (child.opcode === "data_variable" || isArg(child.opcode))
              return expr(child);
            if (!names[child.opcode]) throw new Error("block lạ");
            return expr(child, names[child.opcode]);
          });
          lines.push(
            pad +
              [
                "call",
                JSON.stringify(procName(b.mutation.proccode)),
                ...values,
              ].join(" ")
          );
          continue;
        }
        const head = def.name === "ifelse" ? "if" : def.name;
        lines.push(pad + [head, ...args(b, def)].join(" "));
        def.args
          .filter((a) => a[1] === "c")
          .forEach(([name], i) => {
            if (i === 1) lines.push(pad + "else");
            walk(b.inputs[name]?.block, depth + 1);
          });
      }
    }
    walk(topId, 0);
    return lines.join("\n");
  }

  // Các script của sprite, đánh số #1, #2...
  function snapshot(target) {
    const ids = [],
      parts = [];
    for (const id of target.blocks.getScripts()) {
      try {
        const text = decompile(target, id);
        ids.push(id);
        parts.push("#" + ids.length + "\n" + text);
      } catch {
        /* script có block chưa hỗ trợ: giữ nguyên, không gửi */
      }
    }
    const code = parts.join("\n\n");
    return code.length > 2500 ? { ids: [], code: "" } : { ids, code };
  }

  async function applyCode(vm, target, source, ids) {
    const result = compile(source, vm, target); // lỗi -> ném ra, project giữ nguyên
    if (!result.blocks.length) return;
    for (const v of result.newVars)
      v.owner.createVariable(v.id, v.name, v.type);
    await vm.shareBlocksToTarget(result.blocks, target.id);
    for (const n of result.replaces)
      if (ids[n - 1]) target.blocks.deleteBlock(ids[n - 1]);
    vm.refreshWorkspace();
  }

  // ===== KẾT NỐI SERVER =====
  let sessionId = "",
    token = "",
    conversationId = null,
    busy = false;

  // Mật khẩu không ghi trong code: hỏi người dùng rồi lưu trong trình duyệt
  let appKey = "";
  try {
    appKey = localStorage.getItem("meow-app-key") || "";
  } catch {
    /* bỏ qua */
  }
  const headers = () => ({
    "Content-Type": "application/json",
    "X-App-Key": encodeURIComponent(appKey),
  });

  async function request(endpoint, body = {}, retry = true) {
    let response;
    try {
      response = await Scratch.fetch(SERVER + endpoint, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify(body),
      });
    } catch {
      throw new Error(
        "Không kết nối được server " +
          SERVER +
          ". Kiểm tra link Render hoặc đợi server thức dậy."
      );
    }
    const data = await response.json().catch(() => ({}));
    if (response.status === 403 && retry && endpoint !== "/api/session/ping") {
      appKey = window.prompt("Nhập mật khẩu server của Katty:") || "";
      try {
        localStorage.setItem("meow-app-key", appKey);
      } catch {
        /* bỏ qua */
      }
      return request(endpoint, body, false);
    }
    if (!response.ok) {
      const error = new Error(
        data.error || "Lỗi server (HTTP " + response.status + ")"
      );
      error.status = response.status;
      throw error;
    }
    return data;
  }

  async function newSession() {
    const data = await request("/api/session");
    sessionId = data.sessionId;
    token = data.token;
    conversationId = null;
  }

  function closeSession(keepalive) {
    if (!sessionId) return Promise.resolve();
    const body = JSON.stringify({ sessionId, token });
    sessionId = token = "";
    conversationId = null;
    return Scratch.fetch(SERVER + "/api/session/close", {
      method: "POST",
      headers: headers(),
      body,
      keepalive,
    }).catch(() => {});
  }

  // Gọi API kèm phiên; phiên hết hạn thì tạo lại và gửi lại đúng 1 lần
  async function withSession(endpoint, body) {
    if (!sessionId) await newSession();
    try {
      return await request(endpoint, {
        sessionId,
        token,
        conversationId,
        ...body,
      });
    } catch (error) {
      if (error.status !== 401) throw error;
      await newSession();
      return request(endpoint, { sessionId, token, ...body });
    }
  }

  // ===== GIAO DIỆN CHAT =====
  document.getElementById("meow-chat-host")?.remove();
  const host = document.createElement("div");
  host.id = "meow-chat-host";
  const root = host.attachShadow({ mode: "open" });
  // Không để phím gõ trong khung chat kích hoạt phím tắt của TurboWarp
  for (const type of [
    "keydown",
    "keyup",
    "keypress",
    "paste",
    "copy",
    "cut",
    "wheel",
  ]) {
    host.addEventListener(type, (e) => e.stopPropagation());
  }

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  const style = el("style", {
    textContent: `
    :host { --bg:#f5f6f8; --card:#fff; --text:#25282d; --line:#d9dce1; --accent:#6b7078; }
    @media (prefers-color-scheme: dark) { :host { --bg:#1c1e22; --card:#2a2d33; --text:#eef0f3; --line:#41454c; } }
    * { box-sizing:border-box; font-family:system-ui,sans-serif; }
    button { cursor:pointer; border:0; border-radius:10px; font-size:14px; }
    .fab { touch-action:none; position:fixed; right:18px; bottom:18px; z-index:99999; width:56px; height:56px; border-radius:50%;
      background:var(--accent); box-shadow:0 4px 14px #0004; }
    .fab img { width:36px; height:36px; pointer-events:none; user-select:none; -webkit-user-drag:none; }
    .panel { position:fixed; right:18px; bottom:84px; z-index:99999; width:min(360px,calc(100vw - 36px));
      height:min(520px,calc(100vh - 110px)); display:flex; flex-direction:column; background:var(--bg);
      color:var(--text); border:1px solid var(--line); border-radius:16px; box-shadow:0 10px 30px #0005; overflow:hidden; }
    .panel[hidden] { display:none; }
    header { cursor:move; touch-action:none; user-select:none; display:flex; gap:6px; align-items:center; padding:10px; background:var(--accent); color:#fff; }
    header b { flex:1; }
    header button { background:#fff3; color:#fff; padding:4px 8px; }
    .log { flex:1; overflow-y:auto; padding:10px; display:flex; flex-direction:column; gap:8px; }
    .msg { max-width:88%; padding:8px 11px; border-radius:14px; white-space:pre-wrap; word-break:break-word;
      font-size:14px; background:var(--card); border:1px solid var(--line); align-self:flex-start; }
    .msg.me { align-self:flex-end; background:var(--accent); border-color:var(--accent); color:#fff; }
    .msg.error { border-color:#d9534f; color:#d9534f; }
    pre { margin:6px 0 0; padding:8px; overflow-x:auto; font:12px ui-monospace,monospace; background:var(--bg); border-radius:8px; }
    .input { display:flex; gap:6px; padding:10px; border-top:1px solid var(--line); }
    textarea { flex:1; resize:none; padding:8px; font-size:14px; background:var(--card); color:var(--text);
      border:1px solid var(--line); border-radius:10px; }
    .make { background:var(--card); color:var(--text); border:1px solid var(--accent); padding:0 10px; }
    .send { background:var(--accent); color:#fff; padding:0 14px; }
    button:disabled { opacity:.5; cursor:default; }
  `,
  });

  const log = el("div", { className: "log" });
  const input = el("textarea", {
    rows: 2,
    maxLength: 1000,
    placeholder: "Enter: hỏi Katty, Ctrl+Enter: tạo code",
  });
  const sendButton = el("button", { className: "send", textContent: ">Gửi" });
  const codeButton = el("button", { className: "make", textContent: "+code" });
  const title = el("b", { textContent: "Katty" });
  const memoryButton = el("button", { textContent: "Trí nhớ" });
  const resetButton = el("button", { textContent: "Phiên mới" });
  const closeButton = el("button", {
    textContent: "✕",
    title: "Ẩn khung chat",
  });
  const panel = el(
    "div",
    { className: "panel", hidden: true },
    el("header", {}, title, memoryButton, resetButton, closeButton),
    log,
    el("div", { className: "input" }, input, codeButton, sendButton)
  );
  const fab = el(
    "button",
    { className: "fab", title: "Katty" },
    el("img", { src: CAT_ICON, alt: "Katty", draggable: false })
  );
  root.append(style, panel, fab);
  document.body.append(host);

  // Chỉ dùng textContent, không chèn HTML từ AI
  function say(text, kind = "") {
    const bubble = el("div", { className: "msg " + kind, textContent: text });
    log.append(bubble);
    log.scrollTop = log.scrollHeight;
    return bubble;
  }

  function setBusy(value) {
    busy = value;
    codeButton.disabled =
      sendButton.disabled =
      resetButton.disabled =
      memoryButton.disabled =
        value;
  }

  async function run(task) {
    if (busy) return;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      say("purr~ :3 Katty gặp lỗi: " + error.message, "error");
      console.error("[Katty]", error);
    } finally {
      setBusy(false);
      log.scrollTop = log.scrollHeight;
    }
  }

  function send(mode) {
    const message = input.value.trim();
    if (!message || busy) return;
    input.value = "";
    say((mode === "code" ? "" : "") + message, "me");
    run(async () => {
      const vm = Scratch.vm;
      const target = vm.editingTarget;
      const { ids, code } = snapshot(target);
      const bubble = say("... Prr~ Katty nghĩ đã:3");
      try {
        const data = await withSession("/api/chat", { message, code, mode });
        conversationId = data.conversationId;
        bubble.textContent = data.reply;
        let source = data.code || "";
        if (!source) return;
        try {
          compile(source, vm, target); // kiểm tra trước khi đụng vào project
        } catch (error) {
          const status = say("... Meow! :3 Code bị rối, mình gỡ lại nhé!");
          const fixed = await withSession("/api/fix", {
            code: source,
            error: error.message,
            blocks: /không biết (lệnh|phép)/.test(error.message)
              ? blockList()
              : "",
          });
          status.remove();
          source = fixed.code || "";
        }
        await applyCode(vm, target, source, ids);
        bubble.append(
          el(
            "details",
            {},
            el("summary", {
              textContent: "✓ Meow! :3 Đã ghép vào " + target.getName(),
            }),
            el("pre", { textContent: source })
          )
        );
      } catch (error) {
        if (bubble.textContent.startsWith("Meo... Katty")) bubble.remove();
        throw error;
      }
    });
  }

  // ===== KÉO THẢ =====
  // Đặt vị trí, luôn giữ trong màn hình
  function place(box, x, y) {
    const maxX = Math.max(0, window.innerWidth - box.offsetWidth);
    const maxY = Math.max(0, window.innerHeight - box.offsetHeight);
    Object.assign(box.style, {
      left: Math.min(Math.max(0, x), maxX) + "px",
      top: Math.min(Math.max(0, y), maxY) + "px",
      right: "auto",
      bottom: "auto",
    });
  }

  // Trả về hàm khôi phục vị trí đã lưu (gọi khi hộp đang hiện)
  function draggable(handle, box, key) {
    let start = null,
      moved = false;
    const restore = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved) place(box, saved.x, saved.y);
      } catch {
        /* không lưu được thì dùng vị trí mặc định */
      }
    };
    handle.addEventListener("pointerdown", (e) => {
      moved = false;
      const button = e.target.closest("button");
      if (e.button !== 0 || (button && button !== handle)) return; // bấm nút trên thanh tiêu đề
      const rect = box.getBoundingClientRect();
      start = { x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointermove", (e) => {
      if (!start) return;
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 5) return; // rung tay nhẹ vẫn là bấm
      moved = true;
      place(box, start.left + dx, start.top + dy);
    });
    const end = () => {
      if (start && moved) {
        try {
          localStorage.setItem(
            key,
            JSON.stringify({ x: box.offsetLeft, y: box.offsetTop })
          );
        } catch {
          /* bỏ qua */
        }
      }
      start = null;
    };
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
    window.addEventListener("resize", () => {
      if (box.style.left && box.offsetWidth)
        place(box, box.offsetLeft, box.offsetTop);
    });
    return { restore, wasDragged: () => moved };
  }

  const panelDrag = draggable(
    panel.querySelector("header"),
    panel,
    "meow-panel-pos"
  );
  const fabDrag = draggable(fab, fab, "meow-fab-pos");
  fabDrag.restore();

  function toggle() {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      panelDrag.restore();
      input.focus();
    }
  }

  fab.onclick = (e) => {
    // vừa kéo xong thì không mở/ẩn (bấm bằng bàn phím có detail = 0)
    if (!(e.detail && fabDrag.wasDragged())) toggle();
  };
  closeButton.onclick = toggle;
  sendButton.onclick = () => send("chat");
  codeButton.onclick = () => send("code");
  input.addEventListener("keydown", (e) => {
    // isComposing: đang gõ dở bằng bộ gõ tiếng Việt thì chưa gửi
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      send(e.ctrlKey || e.metaKey ? "code" : "chat");
    }
  });
  resetButton.onclick = () =>
    run(async () => {
      await closeSession();
      await newSession();
      log.replaceChildren();
      say("Meow! :3 Katty sẵn sàng phiên mới ✓");
    });
  memoryButton.onclick = () =>
    run(async () => {
      const data = await withSession("/api/memories/list", {});
      const list = (data.memories || [])
        .map((m) => "• " + m.content)
        .join("\n");
      say(list || "× Mình chưa nhớ gì cả , prr~ :3");
    });
  say("Meow! Mình là Katty. Bạn muốn mình làm gì cho sprite đang mở? :3");

  // Báo còn mở mỗi phút; đóng trang thì xóa phiên
  setInterval(() => {
    if (sessionId)
      request("/api/session/ping", { sessionId, token }).catch(() => {});
  }, 60 * 1000);
  window.addEventListener("pagehide", () => closeSession(true));

  Scratch.extensions.register({
    getInfo: () => ({
      id: "katty",
      name: "Katty",
      color1: "#6B7078",
      color2: "#555A62",
      color3: "#41454C",
      menuIconURI: CAT_ICON,
      blocks: [
        {
          blockType: Scratch.BlockType.BUTTON,
          text: "Mở / ẩn khung chat",
          func: "toggle",
        },
      ],
    }),
    toggle,
  });
})(Scratch);
