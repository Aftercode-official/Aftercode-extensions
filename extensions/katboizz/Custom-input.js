// Name: Custom input
// ID: CustomInput
// Description: Customize input field block with GUI Editor.
// By: Katboizz <https://scratch.mit.edu/users/katboizz/>
// License: MIT

(function (Scratch) {
  'use strict';

  if (!Scratch.extensions.unsandboxed) {
    throw new Error('This extension must run unsandboxed');
  }

  const { BlockType, ArgumentType, vm } = Scratch;
  const runtime = vm.runtime;
  const extId = 'CustomInput';

  let Blockly = null;
  const customFieldTypes = {};
  const pendingRegistrations = [];
  const fieldRegistry = new Map();
  const generatedBlocks = new Map();
  const blockCodeRegistry = new Map();

  const STORAGE_KEY = 'cfie5_saved_block_defs_v1';
  const savedBlockDefs = [];

  function loadSavedBlockDefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function persistSavedBlockDefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedBlockDefs));
    } catch (e) {}
  }

  let _pendingFieldInfo = null;
  const _buildCustomFieldInfo = runtime._buildCustomFieldInfo.bind(runtime);
  runtime._buildCustomFieldInfo = function (fieldName, fieldInfo, ...args) {
    _pendingFieldInfo = fieldInfo;
    return _buildCustomFieldInfo(fieldName, fieldInfo, ...args);
  };

  const _buildCustomFieldType = runtime._buildCustomFieldTypeForScratchBlocks.bind(runtime);
  runtime._buildCustomFieldTypeForScratchBlocks = function (fieldName, output, outputShape, ...args) {
    const res = _buildCustomFieldType(fieldName, output, outputShape, ...args);
    if (_pendingFieldInfo) {
      const fi = _pendingFieldInfo;
      if (fi.color1) res.json.colour = fi.color1;
      if (fi.color2) res.json.colourSecondary = fi.color2;
      if (fi.color3) res.json.colourTertiary = fi.color3;
      if (Object.prototype.hasOwnProperty.call(fi, 'output')) res.json.output = fi.output;
      _pendingFieldInfo = null;
    }
    return res;
  };

  vm.addListener('EXTENSION_FIELD_ADDED', (fieldInfo) => {
    if (Blockly) Blockly.Field.register(fieldInfo.name, fieldInfo.implementation);
    else pendingRegistrations.push([fieldInfo.name, fieldInfo.implementation]);
  });

  let FieldDynamicClass = null;

  function initBlockly(sb) {
    Blockly = sb;
    const FIELD_PADDING = 8;

    const _setAttribute = SVGTextElement.prototype.setAttribute;
    SVGTextElement.prototype.setAttribute = function (attr, val, ...a) {
      if (String(val) === 'NaN' && (attr === 'x' || attr === 'y') &&
          this.getAttribute('class') === 'blocklyText') {
        return _setAttribute.call(this, attr, '0', ...a);
      }
      return _setAttribute.call(this, attr, val, ...a);
    };

    const _endBlockDrag = Blockly.BlockDragger.prototype.endBlockDrag;
    Blockly.BlockDragger.prototype.endBlockDrag = function (...a) {
      const res = _endBlockDrag.apply(this, a);
      for (const child of this.draggingBlock_.childBlocks_ || []) {
        const il = child.inputList;
        if (il.length === 1 && il[0].fieldRow.length === 1 &&
            il[0].fieldRow[0]?.inlineDblRender) child.render();
      }
      return res;
    };

    FieldDynamicClass = class FieldDynamic extends Blockly.Field {
      constructor(value, registryKey) {
        super(value ?? '');
        this.addArgType('String');
        this.addArgType('DynamicDOMField');
        this.inlineDblRender = true;
        this._key = registryKey;
        const def = fieldRegistry.get(registryKey) || {};
        this._def = def;
        this._w = def.width || 150;
        this._h = def.height || 36;
        this._root = null;
        this._fo = null;
        this._resizeObserver = null;
      }

      updateWidth() {
        if (this._root) {
          const exactW = this._root.offsetWidth;
          const exactH = this._root.offsetHeight;
          if (exactW > 0 && exactH > 0) {
            this._w = exactW;
            this._h = exactH;
            this.size_.width = exactW + FIELD_PADDING - 19;
            this.size_.height = Math.max(exactH, 24);
            return;
          }
        }
        this.size_.width = this._w + FIELD_PADDING;
        this.size_.height = this._h;
      }

      render_() {
        if (this._root && this._fo) {
          const w = this._root.offsetWidth;
          const h = this._root.offsetHeight;
          if (w > 0 && h > 0) {
            this._fo.setAttribute('width', String(w + FIELD_PADDING - 19));
            this._fo.setAttribute('height', String(h + 4));
          }
        }
        super.render_();
        if (this.textElement_) this.textElement_.style.display = 'none';
        if (this.sourceBlock_?.svgPath_?.parentNode) {
          const txtNodes = this.sourceBlock_.svgPath_.parentNode.querySelectorAll('g.blocklyEditableText');
          txtNodes.forEach(node => {
            if (!node.contains(this._fo)) node.style.display = 'none';
          });
        }
      }

      init(...args) {
        Blockly.Field.prototype.init.apply(this, args);
        this._buildDOM();
        requestAnimationFrame(() => this._syncSize());
      }

      _buildDOM() {
        const def = this._def;
        const root = document.createElement('div');
        root.className = `cfie-field cfie-${this._key}`;
        root.style.cssText = `
          display: inline-flex; flex-direction: column;
          box-sizing: border-box; position: relative;
          vertical-align: top; margin: 2px 0;
          user-select: none;
        `;
        this._injectCSS();
        root.innerHTML = def.html || '';
        ['mousedown', 'mouseup', 'click', 'wheel', 'contextmenu', 'dblclick']
          .forEach((ev) => root.addEventListener(ev, (e) => e.stopPropagation()));
        if (this.sourceBlock_?.isInFlyout) {
          root.querySelectorAll('input, textarea, select, button')
            .forEach((el) => (el.disabled = true));
        }
        if (typeof def.onMount === 'function') {
          try {
            def.onMount(root, {
              field: this,
              getValue: () => this.getValue(),
              setValue: (v) => this.setValue(v),
              block: this.sourceBlock_,
              isFlyout: !!this.sourceBlock_?.isInFlyout,
            });
          } catch (e) {
            console.error('[CFIE5] onMount error:', e);
          }
        } else {
          this._autoBind(root);
        }
        const fo = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
        fo.setAttribute('x', '2');
        fo.setAttribute('y', '2');
        fo.style.overflow = 'visible';
        fo.appendChild(root);
        this._fo = fo;
        if (this.fieldGroup_) this.fieldGroup_.insertAdjacentElement('afterend', fo);
        this._root = root;
        if (typeof ResizeObserver !== 'undefined') {
          this._resizeObserver = new ResizeObserver(() => this._syncSize());
          this._resizeObserver.observe(root);
        }
      }

      _syncSize() {
        if (!this._root || !this._fo) return;
        const w = this._root.offsetWidth;
        const h = this._root.offsetHeight;
        if (w === 0 || h === 0) return;
        this._w = w;
        this._h = h;
        this._fo.setAttribute('width', String(w + FIELD_PADDING));
        this._fo.setAttribute('height', String(h + 4));
        this.updateWidth();
        if (this.sourceBlock_ && this.sourceBlock_.render) {
          if (!this._pendingRender) {
            this._pendingRender = true;
            requestAnimationFrame(() => {
              this._pendingRender = false;
              try { this.sourceBlock_.render(); } catch(e) {}
            });
          }
        }
      }

      _injectCSS() {
        const id = `cfie5-style-${this._key}`;
        if (document.getElementById(id)) return;
        if (!this._def.css) return;
        const style = document.createElement('style');
        style.id = id;
        style.textContent = this._scopeCSS(this._def.css, `.cfie-${this._key}`);
        document.head.appendChild(style);
      }

      _scopeCSS(css, scope) {
        return css.replace(/(^|\})\s*([^{}]+)\s*\{/g, (m, brace, selectors) => {
          const scoped = selectors.split(',').map((s) => `${scope} ${s.trim()}`).join(', ');
          return `${brace} ${scoped} {`;
        });
      }

      _autoBind(root) {
        const els = root.querySelectorAll('input, textarea, select');
        els.forEach((el) => {
          if (el.type === 'checkbox' || el.type === 'radio') {
            el.checked = String(this.getValue()) === 'true';
          } else {
            el.value = this.getValue() ?? '';
          }
          const sync = () => {
            const v = (el.type === 'checkbox' || el.type === 'radio')
              ? String(el.checked) : el.value;
            this.setValue(v);
          };
          el.addEventListener('input', sync);
          el.addEventListener('change', sync);
        });
      }

      setValue(v) {
        super.setValue(v);
        if (this._def && typeof this._def.onSetValue === 'function') {
          try { this._def.onSetValue(this._root, v, this); } catch (e) {}
        } else if (this._root) {
          const els = this._root.querySelectorAll('input, textarea, select');
          els.forEach((el) => {
            if (el.type === 'checkbox' || el.type === 'radio') {
              el.checked = String(v) === 'true';
            } else if (document.activeElement !== el) {
              el.value = v ?? '';
            }
          });
        }
      }

      showEditor_() {}

      dispose() {
        if (this._resizeObserver) this._resizeObserver.disconnect();
        if (this._fo) this._fo.remove();
        super.dispose();
      }
    };

    while (pendingRegistrations.length) {
      const item = pendingRegistrations.shift();
      if (typeof item === 'function') item();
      else Blockly.Field.register(item[0], item[1]);
    }
  }

  if (typeof Scratch.gui === 'object') {
    Scratch.gui.getBlockly().then(initBlockly);
  }

  function resolveBlockType(t) {
    const s = String(t || '').toLowerCase();
    if (s === 'command' || s === 'cmd') return BlockType.COMMAND;
    if (s === 'reporter' || s === 'rep') return BlockType.REPORTER;
    if (s === 'boolean' || s === 'bool') return BlockType.BOOLEAN;
    if (s === 'hat') return BlockType.HAT;
    return BlockType.REPORTER;
  }

  function registerDynamicField(key, def) {
    if (fieldRegistry.has(key)) return;
    fieldRegistry.set(key, def);
    customFieldTypes[key] = {
      output: ArgumentType.STRING,
      color1: def.color1 || '#8E44AD',
      implementation: { fromJson: () => FieldDynamicClass ? new FieldDynamicClass('', key) : null }
    };
  }

  function openHelpGUI() {
    document.getElementById('cfie-help-modal')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'cfie-help-modal';
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(0,0,0,0.6); z-index: 99999;
      display: flex; justify-content: center; align-items: center;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    `;

    const modal = document.createElement('div');
    modal.style.cssText = `
      background: #1e1e1e; color: #d4d4d4;
      border: 1px solid #3c3c3c; border-radius: 8px;
      width: 760px; max-width: 95vw; height: 85vh;
      display: flex; flex-direction: column;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
      overflow: hidden;
    `;

    const header = document.createElement('div');
    header.style.cssText = `
      padding: 12px 16px; background: #252526;
      border-bottom: 1px solid #3c3c3c;
      display: flex; justify-content: space-between; align-items: center;
    `;
    const title = document.createElement('h2');
    title.textContent = 'Help - Injector Input Field';
    title.style.cssText = 'margin: 0; font-size: 16px; font-weight: 600;';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'X';
    closeBtn.style.cssText = `
      background: none; border: none; color: #aaa;
      font-size: 18px; cursor: pointer; padding: 0 4px;
    `;
    closeBtn.addEventListener('mouseenter', () => (closeBtn.style.color = '#fff'));
    closeBtn.addEventListener('mouseleave', () => (closeBtn.style.color = '#aaa'));
    closeBtn.addEventListener('click', () => overlay.remove());
    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.style.cssText = 'padding: 16px; overflow-y: auto; flex: 1; font-size: 13px; line-height: 1.6; color: #d4d4d4;';

    const styleEl = document.createElement('style');
    styleEl.textContent = `
      #cfie-help-modal h3 { color: #9cdcfe; font-size: 15px; margin: 18px 0 6px; }
      #cfie-help-modal h4 { color: #ce9178; font-size: 13px; margin: 12px 0 4px; }
      #cfie-help-modal p { margin: 6px 0; }
      #cfie-help-modal ul { margin: 6px 0; padding-left: 20px; }
      #cfie-help-modal li { margin: 3px 0; }
      #cfie-help-modal code { background: #2d2d2d; color: #ce9178; padding: 1px 5px; border-radius: 3px; font-family: Consolas, monospace; font-size: 12px; }
      #cfie-help-modal pre { background: #2d2d2d; border: 1px solid #444; border-radius: 4px; padding: 8px; overflow-x: auto; font-family: Consolas, monospace; font-size: 12px; color: #d4d4d4; }
      #cfie-help-modal hr { border: none; border-top: 1px solid #3c3c3c; margin: 16px 0; }
      #cfie-help-modal table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 12px; }
      #cfie-help-modal th, #cfie-help-modal td { border: 1px solid #3c3c3c; padding: 6px 8px; text-align: left; }
      #cfie-help-modal th { background: #252526; color: #9cdcfe; }
    `;
    body.appendChild(styleEl);

    const content = document.createElement('div');
    content.innerHTML = `
      <h3>English</h3>
      <p>Custom Input Field lets you create custom Scratch blocks with fully customizable HTML/CSS/JS fields embedded directly in the block.</p>

      <h4>Blocks</h4>
      <ul>
        <li><code>open multi block editor GUI</code> - opens the visual editor.</li>
        <li><code>open help</code> - opens this help window.</li>
        <li><code>register DOM field [NAME] as [BLOCKTYPE] block text [TEXT] with HTML [HTML] and CSS [CSS] color [COLOR]</code> - registers one or more blocks. Separate multiple values in each argument with <code>---</code>; values are matched by index.</li>
        <li><code>remove DOM field [NAME]</code> - removes a registered block.</li>
        <li><code>list of registered DOM fields</code> - lists all registered names.</li>
        <li><code>clear saved editor blocks</code> - clears definitions saved in the editor GUI.</li>
      </ul>

      <h4>Editor GUI</h4>
      <ul>
        <li>Left sidebar: list of saved blocks. Click to edit, X to delete, "+ Add Block" to create.</li>
        <li>Right panel: edit name, type, text, color, HTML, CSS, Custom JS, Block Code.</li>
        <li>Preview: shows the block with its color, text, and real DOM field.</li>
        <li>Save All (Editor Only): saves definitions to localStorage. Does not register to Scratch.</li>
        <li>Save & Register to Web Editor: saves and registers all blocks to the Scratch palette immediately.</li>
      </ul>

      <h4>Field Properties</h4>
      <table>
        <tr><th>Property</th><th>Description</th></tr>
        <tr><td>Name</td><td>Unique identifier. Non-alphanumeric characters become <code>_</code>.</td></tr>
        <tr><td>Block Type</td><td>command, reporter, boolean, or hat.</td></tr>
        <tr><td>Block Text</td><td>Label shown on the block. Use <code>[FIELD]</code> as placeholder.</td></tr>
        <tr><td>Block Color</td><td>Hex color. Use <code>#111---#222</code> to give each block a different color.</td></tr>
        <tr><td>HTML</td><td>Markup for the field. Any DOM element works.</td></tr>
        <tr><td>CSS</td><td>Styles for the field. Automatically scoped to <code>.cfie-&lt;name&gt;</code>.</td></tr>
        <tr><td>Custom JS</td><td>Function body run when the field is mounted.</td></tr>
        <tr><td>Block Code</td><td>Function body run when the block executes.</td></tr>
      </table>

      <h4>Custom JS (onMount)</h4>
      <p>Runs once when the field DOM is created. Receives <code>(root, api)</code>:</p>
      <ul>
        <li><code>root</code> - container div holding your HTML.</li>
        <li><code>api</code> - <code>{ field, getValue(), setValue(v), block, isFlyout }</code>.</li>
      </ul>
      <p>If left empty, every <code>input</code>, <code>textarea</code>, and <code>select</code> inside the HTML is auto-bound to the field value.</p>
      <pre>const i = root.querySelector('input');
i.value = api.getValue() || '#8E44AD';
i.addEventListener('input', e => api.setValue(e.target.value));</pre>

      <h4>Block Code</h4>
      <p>Runs when the block executes. Receives <code>(args, util, runtime, vm)</code>:</p>
      <ul>
        <li><code>args</code> - block arguments. <code>args.FIELD</code> is the field value.</li>
        <li><code>util</code> - BlockUtility (<code>util.target</code>, <code>util.stackFrame</code>, <code>util.thread</code>).</li>
        <li><code>runtime</code> - Scratch runtime.</li>
        <li><code>vm</code> - Scratch VM.</li>
      </ul>
      <p>If left empty, reporter/boolean return <code>args.FIELD</code>, command/hat do nothing.</p>
      <pre>return Number(args.FIELD) * 2;</pre>

      <h4>Multi-Block Example</h4>
      <pre>NAME:      myField1---myField2
BLOCKTYPE: reporter
TEXT:      my [FIELD] block 1---my [FIELD] block 2
HTML:      &lt;input type="text" value="hello"&gt;---&lt;button&gt;Click&lt;/button&gt;
CSS:       input{...}---button{...}
COLOR:     #8E44AD</pre>
      <p>Creates <code>myField1</code> and <code>myField2</code>. Missing values fall back to defaults; extra values are ignored.</p>

      <h4>Images and Media</h4>
      <p>Because the extension is unsandboxed, you can embed static images, file uploads with FileReader, clipboard paste, canvas drawing, SVG, audio, video, and iframes. Resize large images before saving to avoid bloating the project.</p>

      <h4>Block Shape</h4>
      <p>Scratch does not expose an API to customize block outlines. The outline stays rectangular, rounded (reporter/boolean), or hat-shaped. The field contents can still look like any shape using HTML, CSS, SVG, or canvas.</p>

      <h4>Persistence</h4>
      <p>Definitions are stored in localStorage under <code>cfie5_saved_block_defs_v1</code>. The editor loads them on open. Registered blocks are not re-registered on page reload; run the register block or use Save & Register again.</p>

      <h4>Security</h4>
      <p>This extension runs unsandboxed. Custom JS and Block Code execute arbitrary JavaScript with full page access. Only use definitions and code you trust.</p>

      <hr>

      <h3>Tiếng Việt</h3>
      <p>Custom Input cho phép tạo block Scratch tùy chỉnh với field HTML/CSS/JS nhúng trực tiếp trong block.</p>

      <h4>Các block</h4>
      <ul>
        <li><code>open multi block editor GUI</code> - mở editor trực quan.</li>
        <li><code>open help</code> - mở cửa sổ hướng dẫn này.</li>
        <li><code>register DOM field [NAME] as [BLOCKTYPE] block text [TEXT] with HTML [HTML] and CSS [CSS] color [COLOR]</code> - đăng ký một hoặc nhiều block. Phân tách nhiều giá trị trong mỗi argument bằng <code>---</code>; giá trị ghép theo index.</li>
        <li><code>remove DOM field [NAME]</code> - xóa block đã đăng ký.</li>
        <li><code>list of registered DOM fields</code> - liệt kê tên đã đăng ký.</li>
        <li><code>clear saved editor blocks</code> - xóa định nghĩa đã lưu trong editor GUI.</li>
      </ul>

      <h4>Editor GUI</h4>
      <ul>
        <li>Sidebar trái: danh sách block đã lưu. Click để sửa, X để xóa, "+ Add Block" để tạo.</li>
        <li>Panel phải: sửa name, type, text, color, HTML, CSS, Custom JS, Block Code.</li>
        <li>Preview: hiển thị block với màu, text, và field DOM thật.</li>
        <li>Save All (Editor Only): lưu định nghĩa vào localStorage. Không đăng ký vào Scratch.</li>
        <li>Save & Register to Web Editor: lưu và đăng ký mọi block vào palette Scratch ngay.</li>
      </ul>

      <h4>Thuộc tính field</h4>
      <table>
        <tr><th>Thuộc tính</th><th>Mô tả</th></tr>
        <tr><td>Name</td><td>Định danh duy nhất. Ký tự không phải chữ/số thành <code>_</code>.</td></tr>
        <tr><td>Block Type</td><td>command, reporter, boolean, hoặc hat.</td></tr>
        <tr><td>Block Text</td><td>Nhãn hiển thị. Dùng <code>[FIELD]</code> làm placeholder.</td></tr>
        <tr><td>Block Color</td><td>Màu hex. Dùng <code>#111---#222</code> để mỗi block một màu.</td></tr>
        <tr><td>HTML</td><td>Markup của field. Mọi phần tử DOM đều được.</td></tr>
        <tr><td>CSS</td><td>Style cho field. Tự động scope theo <code>.cfie-&lt;name&gt;</code>.</td></tr>
        <tr><td>Custom JS</td><td>Thân hàm chạy khi field được mount.</td></tr>
        <tr><td>Block Code</td><td>Thân hàm chạy khi block thực thi.</td></tr>
      </table>

      <h4>Custom JS (onMount)</h4>
      <p>Chạy một lần khi DOM field được tạo. Nhận <code>(root, api)</code>:</p>
      <ul>
        <li><code>root</code> - div chứa HTML của bạn.</li>
        <li><code>api</code> - <code>{ field, getValue(), setValue(v), block, isFlyout }</code>.</li>
      </ul>
      <p>Nếu để trống, mọi <code>input</code>, <code>textarea</code>, <code>select</code> trong HTML được tự bind vào giá trị field.</p>
      <pre>const i = root.querySelector('input');
i.value = api.getValue() || '#8E44AD';
i.addEventListener('input', e => api.setValue(e.target.value));</pre>

      <h4>Block Code</h4>
      <p>Chạy khi block thực thi. Nhận <code>(args, util, runtime, vm)</code>:</p>
      <ul>
        <li><code>args</code> - argument của block. <code>args.FIELD</code> là giá trị field.</li>
        <li><code>util</code> - BlockUtility (<code>util.target</code>, <code>util.stackFrame</code>, <code>util.thread</code>).</li>
        <li><code>runtime</code> - Scratch runtime.</li>
        <li><code>vm</code> - Scratch VM.</li>
      </ul>
      <p>Nếu để trống, reporter/boolean trả về <code>args.FIELD</code>, command/hat không làm gì.</p>
      <pre>return Number(args.FIELD) * 2;</pre>

      <h4>Ví dụ nhiều block</h4>
      <pre>NAME:      myField1---myField2
BLOCKTYPE: reporter
TEXT:      my [FIELD] block 1---my [FIELD] block 2
HTML:      &lt;input type="text" value="hello"&gt;---&lt;button&gt;Click&lt;/button&gt;
CSS:       input{...}---button{...}
COLOR:     #8E44AD</pre>
      <p>Tạo <code>myField1</code> và <code>myField2</code>. Giá trị thiếu dùng mặc định; giá trị dư bị bỏ qua.</p>

      <h4>Ảnh và media</h4>
      <p>Vì extension unsandboxed, bạn có thể nhúng ảnh tĩnh, upload file với FileReader, paste clipboard, vẽ canvas, SVG, audio, video, và iframe. Resize ảnh lớn trước khi lưu để tránh project phình.</p>

      <h4>Hình dạng block</h4>
      <p>Scratch không cung cấp API tùy chỉnh đường viền block. Đường viền vẫn là chữ nhật, bo tròn (reporter/boolean), hoặc hat. Nội dung field vẫn có thể trông giống bất kỳ hình dạng nào bằng HTML, CSS, SVG, hoặc canvas.</p>

      <h4>Lưu trữ</h4>
      <p>Định nghĩa được lưu trong localStorage dưới key <code>cfie5_saved_block_defs_v1</code>. Editor load khi mở. Block đã đăng ký không tự đăng ký lại khi reload trang; chạy block register hoặc dùng Save & Register lần nữa.</p>

      <h4>Bảo mật</h4>
      <p>Extension chạy unsandboxed. Custom JS và Block Code thực thi JavaScript tùy ý với quyền truy cập đầy đủ trang. Chỉ dùng định nghĩa và code bạn tin tưởng.</p>
    `;
    body.appendChild(content);

    modal.append(header, body);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) overlay.remove();
    });
  }

  function openEditorGUI() {
    document.getElementById('cfie-editor-modal')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'cfie-editor-modal';
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(0,0,0,0.6); z-index: 99999;
      display: flex; justify-content: center; align-items: center;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    `;

    const modal = document.createElement('div');
    modal.style.cssText = `
      background: #1e1e1e; color: #d4d4d4;
      border: 1px solid #3c3c3c; border-radius: 8px;
      width: 900px; max-width: 95vw; height: 85vh;
      display: flex; flex-direction: column;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
      overflow: hidden;
    `;

    const header = document.createElement('div');
    header.style.cssText = `
      padding: 12px 16px; background: #252526;
      border-bottom: 1px solid #3c3c3c;
      display: flex; justify-content: space-between; align-items: center;
    `;
    const title = document.createElement('h2');
    title.textContent = 'Custom input editor';
    title.style.cssText = 'margin: 0; font-size: 16px; font-weight: 600;';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'X';
    closeBtn.style.cssText = `
      background: none; border: none; color: #aaa;
      font-size: 18px; cursor: pointer; padding: 0 4px;
    `;
    closeBtn.addEventListener('mouseenter', () => (closeBtn.style.color = '#fff'));
    closeBtn.addEventListener('mouseleave', () => (closeBtn.style.color = '#aaa'));
    closeBtn.addEventListener('click', () => overlay.remove());

    const helpBtn = document.createElement('button');
    helpBtn.textContent = '?';
    helpBtn.title = 'Help / Hướng dẫn';
    helpBtn.style.cssText = `
      background: none; border: 1px solid #555; color: #aaa;
      font-size: 14px; font-weight: 700; cursor: pointer;
      padding: 2px 8px; border-radius: 4px; margin-right: 8px;
    `;
    helpBtn.addEventListener('mouseenter', () => { helpBtn.style.color = '#fff'; helpBtn.style.borderColor = '#0e639c'; });
    helpBtn.addEventListener('mouseleave', () => { helpBtn.style.color = '#aaa'; helpBtn.style.borderColor = '#555'; });
    helpBtn.addEventListener('click', () => openHelpGUI());

    const headerRight = document.createElement('div');
    headerRight.style.cssText = 'display: flex; align-items: center;';
    headerRight.append(helpBtn, closeBtn);
    header.append(title, headerRight);

    const main = document.createElement('div');
    main.style.cssText = 'display: flex; flex: 1; overflow: hidden;';

    const sidebar = document.createElement('div');
    sidebar.style.cssText = `
      width: 220px; background: #252526; border-right: 1px solid #3c3c3c;
      display: flex; flex-direction: column;
    `;
    const sideHeader = document.createElement('div');
    sideHeader.style.cssText = 'padding: 8px 12px; font-size: 12px; color: #aaa; font-weight: 600; border-bottom: 1px solid #3c3c3c;';
    sideHeader.textContent = 'SAVED BLOCKS';
    const blockList = document.createElement('div');
    blockList.style.cssText = 'flex: 1; overflow-y: auto; padding: 4px;';
    const addBtn = document.createElement('button');
    addBtn.textContent = '+ Add Block';
    addBtn.style.cssText = `
      margin: 8px; padding: 8px; border-radius: 4px;
      border: 1px solid #0e639c; background: #0e639c; color: #fff;
      cursor: pointer; font-size: 13px; font-weight: 600;
    `;
    sidebar.append(sideHeader, blockList, addBtn);

    const editorPanel = document.createElement('div');
    editorPanel.style.cssText = 'flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px;';

    const emptyMsg = document.createElement('div');
    emptyMsg.textContent = 'No block selected. Click "+ Add Block" to start.';
    emptyMsg.style.cssText = 'color: #888; text-align: center; margin-top: 40px; font-size: 14px;';
    editorPanel.appendChild(emptyMsg);

    main.append(sidebar, editorPanel);

    const footer = document.createElement('div');
    footer.style.cssText = `
      padding: 12px 16px; background: #252526;
      border-top: 1px solid #3c3c3c;
      display: flex; justify-content: flex-end; gap: 8px; align-items: center;
    `;

    const statusText = document.createElement('span');
    statusText.style.cssText = 'margin-right: auto; font-size: 12px; color: #888;';

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Close';
    cancelBtn.style.cssText = `
      padding: 6px 16px; border-radius: 4px; border: 1px solid #444;
      background: #2d2d2d; color: #ddd; cursor: pointer; font-size: 13px;
    `;
    cancelBtn.addEventListener('click', () => overlay.remove());

    const saveDefsBtn = document.createElement('button');
    saveDefsBtn.textContent = 'Save All (Editor Only)';
    saveDefsBtn.title = 'Save blocks to the editor GUI. They reappear when you reopen the editor. Does not register to the Scratch GUI.';
    saveDefsBtn.style.cssText = `
      padding: 6px 16px; border-radius: 4px; border: 1px solid #555;
      background: #3a3a3a; color: #eee; cursor: pointer; font-size: 13px; font-weight: 600;
    `;

    const registerBtn = document.createElement('button');
    registerBtn.textContent = 'Save & Register to Web Editor';
    registerBtn.title = 'Save to the editor GUI AND register the blocks into the Scratch web editor immediately.';
    registerBtn.style.cssText = `
      padding: 6px 16px; border-radius: 4px; border: 1px solid #0e639c;
      background: #0e639c; color: #fff; cursor: pointer; font-size: 13px; font-weight: 600;
    `;

    footer.append(statusText, cancelBtn, saveDefsBtn, registerBtn);

    modal.append(header, main, footer);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const blockDefs = savedBlockDefs.map(d => ({ ...d }));
    let selectedIdx = blockDefs.length ? 0 : -1;
    let idCounter = 0;

    let styleNode = document.createElement('style');
    document.head.appendChild(styleNode);

    const mkInputGroup = (parent, labelText, type = 'text', value = '', placeholder = '') => {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display: flex; flex-direction: column; gap: 4px;';
      const label = document.createElement('label');
      label.textContent = labelText;
      label.style.cssText = 'font-size: 12px; color: #aaa; font-weight: 500;';
      let input;
      if (type === 'textarea') {
        input = document.createElement('textarea');
        input.rows = 5;
        input.style.cssText = `
          background: #2d2d2d; border: 1px solid #444; color: #eee;
          border-radius: 4px; padding: 8px; font-family: Consolas, monospace;
          font-size: 12px; outline: none; resize: vertical; width: 100%;
          box-sizing: border-box;
        `;
      } else {
        input = document.createElement('input');
        input.type = type;
        input.style.cssText = `
          background: #2d2d2d; border: 1px solid #444; color: #eee;
          border-radius: 4px; padding: 8px; font-family: inherit;
          font-size: 13px; outline: none; width: 100%; box-sizing: border-box;
        `;
      }
      input.value = value;
      input.placeholder = placeholder;
      input.addEventListener('focus', () => (input.style.borderColor = '#0e639c'));
      input.addEventListener('blur', () => (input.style.borderColor = '#444'));
      wrap.append(label, input);
      parent.appendChild(wrap);
      return input;
    };

    const renderSidebar = () => {
      blockList.innerHTML = '';
      if (blockDefs.length === 0) {
        const empty = document.createElement('div');
        empty.textContent = '(no saved blocks)';
        empty.style.cssText = 'color: #666; font-size: 12px; padding: 8px; text-align: center;';
        blockList.appendChild(empty);
      }
      blockDefs.forEach((b, i) => {
        const item = document.createElement('div');
        item.style.cssText = `
          padding: 8px 10px; margin: 2px 0; border-radius: 4px; cursor: pointer;
          font-size: 13px; display: flex; justify-content: space-between; align-items: center;
          background: ${i === selectedIdx ? '#094771' : 'transparent'};
          color: ${i === selectedIdx ? '#fff' : '#ccc'};
        `;
        item.addEventListener('mouseenter', () => {
          if (i !== selectedIdx) item.style.background = '#2a2d2e';
        });
        item.addEventListener('mouseleave', () => {
          if (i !== selectedIdx) item.style.background = 'transparent';
        });
        const nameSpan = document.createElement('span');
        nameSpan.textContent = b.name || '(unnamed)';
        nameSpan.style.cssText = 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;';
        const delBtn = document.createElement('span');
        delBtn.textContent = 'X';
        delBtn.style.cssText = 'color: #f48771; cursor: pointer; padding: 0 4px;';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          blockDefs.splice(i, 1);
          if (selectedIdx === i) selectedIdx = blockDefs.length ? Math.max(0, i - 1) : -1;
          else if (selectedIdx > i) selectedIdx--;
          renderSidebar();
          renderEditor();
        });
        item.append(nameSpan, delBtn);
        item.addEventListener('click', () => {
          selectedIdx = i;
          renderSidebar();
          renderEditor();
        });
        blockList.appendChild(item);
      });
    };

    const renderEditor = () => {
      editorPanel.innerHTML = '';
      if (selectedIdx < 0 || selectedIdx >= blockDefs.length) {
        const msg = document.createElement('div');
        msg.textContent = 'No block selected. Click "+ Add Block" to start.';
        msg.style.cssText = 'color: #888; text-align: center; margin-top: 40px; font-size: 14px;';
        editorPanel.appendChild(msg);
        return;
      }
      const b = blockDefs[selectedIdx];

      const nameInp = mkInputGroup(editorPanel, 'Field / Block Name (Identifier)', 'text', b.name, 'e.g. myColorPicker');

      const typeWrap = document.createElement('div');
      typeWrap.style.cssText = 'display: flex; flex-direction: column; gap: 4px;';
      const typeLabel = document.createElement('label');
      typeLabel.textContent = 'Block Type';
      typeLabel.style.cssText = 'font-size: 12px; color: #aaa; font-weight: 500;';
      typeWrap.appendChild(typeLabel);

      const typeBtnRow = document.createElement('div');
      typeBtnRow.style.cssText = 'display: flex; gap: 4px; flex-wrap: wrap;';

      const typeOptions = ['command', 'reporter', 'boolean', 'hat'];
      const typeBtns = {};

      const updateTypeButtons = (active) => {
        for (const t of typeOptions) {
          const btn = typeBtns[t];
          const on = t === active;
          btn.style.background = on ? '#0e639c' : '#2d2d2d';
          btn.style.borderColor = on ? '#0e639c' : '#444';
          btn.style.color = on ? '#fff' : '#ccc';
        }
      };

      for (const t of typeOptions) {
        const btn = document.createElement('button');
        btn.textContent = t;
        btn.style.cssText = `
          padding: 6px 12px; border-radius: 4px;
          border: 1px solid #444; background: #2d2d2d; color: #ccc;
          cursor: pointer; font-size: 12px; font-weight: 600;
          text-transform: capitalize;
        `;
        btn.addEventListener('mouseenter', () => {
          if (b.blockType !== t) btn.style.background = '#3a3a3a';
        });
        btn.addEventListener('mouseleave', () => {
          if (b.blockType !== t) btn.style.background = '#2d2d2d';
        });
        btn.addEventListener('click', () => {
          b.blockType = t;
          updateTypeButtons(t);
          renderSidebar();
          updatePreview();
        });
        typeBtns[t] = btn;
        typeBtnRow.appendChild(btn);
      }

      updateTypeButtons(b.blockType || 'reporter');
      typeWrap.appendChild(typeBtnRow);
      editorPanel.appendChild(typeWrap);

      const textInp = mkInputGroup(editorPanel, 'Block Text (use [FIELD])', 'text', b.text, 'my [FIELD] block');
      const colorInp = mkInputGroup(editorPanel, 'Block Color', 'color', b.color);
      const htmlInp = mkInputGroup(editorPanel, 'HTML', 'textarea', b.html, '<input type="text" class="cfie-input" value="hello">');
      const cssInp = mkInputGroup(editorPanel, 'CSS', 'textarea', b.css, '.cfie-input{...}');
      const jsInp = mkInputGroup(editorPanel, 'Custom JS (DOM mount handler)', 'textarea', b.jsCode, '');
      const blockCodeInp = mkInputGroup(editorPanel, 'Block Code (JS function body)', 'textarea', b.blockCode, '');

      const syncState = () => {
        b.name = nameInp.value;
        b.text = textInp.value;
        b.color = colorInp.value;
        b.html = htmlInp.value;
        b.css = cssInp.value;
        b.jsCode = jsInp.value;
        b.blockCode = blockCodeInp.value;
      };
      [nameInp, textInp, htmlInp, cssInp, jsInp, blockCodeInp].forEach(el =>
        el.addEventListener('input', () => { syncState(); renderSidebar(); updatePreview(); })
      );
      colorInp.addEventListener('input', () => { syncState(); updatePreview(); });

      const previewWrap = document.createElement('div');
      previewWrap.style.cssText = 'display: flex; flex-direction: column; gap: 4px; margin-top: 8px;';
      const previewLabel = document.createElement('label');
      previewLabel.textContent = 'Preview (block + field)';
      previewLabel.style.cssText = 'font-size: 12px; color: #aaa; font-weight: 500;';
      const previewBox = document.createElement('div');
      previewBox.style.cssText = `
        background: #2d2d2d; border: 1px solid #444; border-radius: 6px;
        padding: 16px; display: flex; justify-content: center; align-items: center;
        min-height: 60px; overflow: auto;
      `;
      previewWrap.append(previewLabel, previewBox);
      editorPanel.appendChild(previewWrap);

      const buildBlockPreview = () => {
        previewBox.innerHTML = '';

        const blockEl = document.createElement('div');
        const isReporter = b.blockType === 'reporter' || b.blockType === 'boolean';
        const isHat = b.blockType === 'hat';
        const bg = b.color || '#8E44AD';

        blockEl.style.cssText = `
          display: inline-flex; align-items: center; gap: 6px;
          background: ${bg};
          color: #fff;
          font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
          font-size: 13px; font-weight: 500;
          padding: 6px 12px;
          border-radius: ${isHat ? '24px 24px 4px 4px' : isReporter ? '24px' : '4px'};
          position: relative;
          box-shadow: inset 0 0 0 1px rgba(0,0,0,0.2), 0 2px 4px rgba(0,0,0,0.3);
          min-height: 32px;
          box-sizing: border-box;
        `;

        if (isHat) {
          const notch = document.createElement('div');
          notch.style.cssText = `
            position: absolute; top: -6px; left: 12px;
            width: 30px; height: 8px;
            background: ${bg};
            border-radius: 8px 8px 0 0;
          `;
          blockEl.appendChild(notch);
        }

        const textTemplate = b.text || 'my [FIELD] block';
        const parts = textTemplate.split('[FIELD]');

        const fieldWrap = document.createElement('div');
        fieldWrap.className = `preview-field cfie-${b.name}`;
        fieldWrap.style.cssText = `
          display: inline-flex; flex-direction: column;
          box-sizing: border-box; position: relative;
          vertical-align: middle;
        `;
        fieldWrap.innerHTML = b.html || '<input type="text" value="hello">';

        const scopedCss = (b.css || '').replace(/(^|\})\s*([^{}]+)\s*\{/g, (m, brace, selectors) => {
          const scoped = selectors.split(',').map((s) => `.preview-field ${s.trim()}`).join(', ');
          return `${brace} ${scoped} {`;
        });
        styleNode.textContent = scopedCss;

        fieldWrap.querySelectorAll('input, textarea, select, button').forEach(el => {
          el.disabled = true;
        });

        const nodes = [];
        parts.forEach((part, i) => {
          if (part) {
            const span = document.createElement('span');
            span.textContent = part;
            span.style.cssText = 'white-space: pre; user-select: none;';
            nodes.push(span);
          }
          if (i < parts.length - 1) {
            nodes.push(fieldWrap);
          }
        });

        if (!textTemplate.includes('[FIELD]')) {
          nodes.push(fieldWrap);
        }

        nodes.forEach(n => blockEl.appendChild(n));
        previewBox.appendChild(blockEl);
      };

      const updatePreview = () => {
        syncState();
        buildBlockPreview();
      };
      updatePreview();
    };

    addBtn.addEventListener('click', () => {
      const idx = blockDefs.length;
      const key = `block_${idCounter++}_${Date.now()}`;
      blockDefs.push({
        _id: key,
        name: `myField_${idx + 1}`,
        blockType: 'reporter',
        text: `my [FIELD] block ${idx + 1}`,
        html: '<input type="text" class="cfie-input" value="hello">',
        css: '.cfie-input{background:#1e1e1e;color:#eee;border:1px solid #444;border-radius:4px;padding:4px 8px;font-family:monospace;outline:none;}',
        color: '#8E44AD',
        jsCode: '',
        blockCode: '',
      });
      selectedIdx = idx;
      renderSidebar();
      renderEditor();
    });

    saveDefsBtn.addEventListener('click', () => {
      savedBlockDefs.length = 0;
      for (const b of blockDefs) savedBlockDefs.push({ ...b });
      persistSavedBlockDefs();
      statusText.textContent = `Saved ${blockDefs.length} block(s) to editor GUI. Click "Save & Register" to apply to Scratch.`;
      statusText.style.color = '#4caf50';
    });

    registerBtn.addEventListener('click', () => {
      if (blockDefs.length === 0) {
        alert('Add at least one block.');
        return;
      }
      const usedNames = new Set();
      for (const b of blockDefs) {
        const n = String(b.name).trim().replace(/[^a-zA-Z0-9_]/g, '_');
        if (!n) { alert('All blocks need a valid name.'); return; }
        if (usedNames.has(n)) { alert(`Duplicate name: ${n}`); return; }
        usedNames.add(n);
      }

      const buildOnMount = (jsCode) => {
        if (!jsCode || !jsCode.trim()) return undefined;
        try { return new Function('root', 'api', jsCode); }
        catch (e) { alert('Invalid JS DOM code: ' + e.message); return undefined; }
      };
      const buildBlockCode = (blockCode) => {
        if (!blockCode || !blockCode.trim()) return undefined;
        try { return new Function('args', 'util', 'runtime', 'vm', blockCode); }
        catch (e) { alert('Invalid block code: ' + e.message); return undefined; }
      };

      savedBlockDefs.length = 0;
      for (const b of blockDefs) savedBlockDefs.push({ ...b });
      persistSavedBlockDefs();

      for (const b of blockDefs) {
        const name = String(b.name).trim().replace(/[^a-zA-Z0-9_]/g, '_');
        if (fieldRegistry.has(name)) {
          try { inst.removeField({ NAME: name }); } catch (e) {}
        }
        const onMount = buildOnMount(b.jsCode);
        const blockFn = buildBlockCode(b.blockCode);
        inst.registerFieldAdvanced({
          NAME: name,
          BLOCKTYPE: b.blockType,
          TEXT: b.text,
          HTML: b.html,
          CSS: b.css,
          COLOR: b.color,
        }, { onMount, blockFn });
      }

      statusText.textContent = `Saved & registered ${blockDefs.length} block(s) to Scratch web editor.`;
      statusText.style.color = '#4caf50';
    });

    renderSidebar();
    renderEditor();

    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) overlay.remove();
    });
  }

  class CFIE5Extension {
    getInfo() {
      const blocks = [
        {
          func: 'openHelp',
          blockType: BlockType.BUTTON,
          text: 'Documentation / Hướng dẫn',
        },
        {
          opcode: 'openEditor',
          blockType: BlockType.COMMAND,
          text: 'open multi block editor GUI',
        },
        {
          opcode: 'registerFieldAdvanced',
          blockType: BlockType.COMMAND,
          text: 'register DOM field [NAME] as [BLOCKTYPE] block text [TEXT] with HTML [HTML] and CSS [CSS] color [COLOR]',
          arguments: {
            NAME: { type: ArgumentType.STRING, defaultValue: 'myField1' },
            BLOCKTYPE: {
              type: ArgumentType.STRING,
              menu: 'blockTypeMenu',
              defaultValue: 'reporter',
            },
            TEXT: {
              type: ArgumentType.STRING,
              defaultValue: 'my [FIELD] block 1',
            },
            HTML: {
              type: ArgumentType.STRING,
              defaultValue: '<input type="text" class="cfie-input" value="hello">---<button class="cfie-btn">Click</button>',
            },
            CSS: {
              type: ArgumentType.STRING,
              defaultValue: '.cfie-input{background:#1e1e1e;color:#eee;border:1px solid #444;border-radius:4px;padding:4px 8px;font-family:monospace;outline:none;}---.cfie-btn{background:#0e639c;color:#fff;border:none;border-radius:4px;padding:4px 10px;cursor:pointer;}',
            },
            COLOR: { type: ArgumentType.COLOR, defaultValue: '#8E44AD' },
          },
        },
        {
          opcode: 'removeField',
          blockType: BlockType.COMMAND,
          text: 'remove DOM field [NAME]',
          arguments: {
            NAME: { type: ArgumentType.STRING, defaultValue: 'myField1' },
          },
        },
        {
          opcode: 'listFields',
          blockType: BlockType.REPORTER,
          text: 'list of registered DOM fields',
        },
        {
          opcode: 'clearSaved',
          blockType: BlockType.COMMAND,
          text: 'clear saved editor blocks',
        },
        '---'
      ];

      for (const [key, info] of generatedBlocks) {
        const def = info.def;
        const shadowType = `${extId}_shadow_${key}`;
        blocks.push({
          opcode: def.opcode,
          blockType: def.blockType,
          text: def.blockText,
          arguments: {
            FIELD: { type: key, defaultValue: def.defaultValue ?? '', exemptFromNormalization: true },
          },
        });
        blocks.push({
          blockType: BlockType.XML,
          xml: `<block type="${shadowType}"></block>`,
          hideFromPalette: true,
        });
      }

      return {
        id: extId,
        name: 'Custom input',
        color1: '#8E44AD',
        blocks,
        menus: {
          blockTypeMenu: {
            items: [
              { text: 'command', value: 'command' },
              { text: 'reporter', value: 'reporter' },
              { text: 'boolean', value: 'boolean' },
              { text: 'hat', value: 'hat' },
            ],
          },
        },
        customFieldTypes,
      };
    }

    openEditor() {
      openEditorGUI();
    }

    openHelp() {
      openHelpGUI();
    }

    registerFieldAdvanced(args, extras = {}) {
      const SEP = '---';
      const splitMulti = (val) => String(val ?? '').split(new RegExp(`\\s*${SEP}\\s*`));
      const names = splitMulti(args.NAME);
      const types = splitMulti(args.BLOCKTYPE);
      const texts = splitMulti(args.TEXT);
      const htmls = splitMulti(args.HTML);
      const csses = splitMulti(args.CSS);
      const colors = splitMulti(args.COLOR);

      const count = names.length;
      if (count === 0 || !names[0].trim()) return;

      const pick = (arr, i, fallback) => (arr[i] !== undefined && arr[i] !== '' ? arr[i] : fallback);

      const buildOnMount = (js) => {
        if (!js || !js.trim()) return undefined;
        try { return new Function('root', 'api', js); }
        catch (e) { return undefined; }
      };
      const buildBlockCode = (code) => {
        if (!code || !code.trim()) return undefined;
        try { return new Function('args', 'util', 'runtime', 'vm', code); }
        catch (e) { return undefined; }
      };

      for (let i = 0; i < count; i++) {
        const rawName = pick(names, i, '').trim();
        if (!rawName) continue;
        const name = rawName.replace(/[^a-zA-Z0-9_]/g, '_');

        if (fieldRegistry.has(name)) {
          try { this.removeField({ NAME: name }); } catch (e) {}
        }

        const blockType = resolveBlockType(pick(types, i, 'reporter'));
        const text = pick(texts, i, `my [FIELD] block ${i + 1}`);
        const html = pick(htmls, i, '<input type="text" class="cfie-input" value="hello">');
        const css = pick(csses, i, '.cfie-input{background:#1e1e1e;color:#eee;border:1px solid #444;border-radius:4px;padding:4px 8px;font-family:monospace;outline:none;}');
        const color = pick(colors, i, '#8E44AD');

        const onMount = extras.onMount && i === 0 ? extras.onMount : buildOnMount('');
        const blockFn = extras.blockFn && i === 0 ? extras.blockFn : buildBlockCode('');

        const def = {
          html,
          css,
          blockType,
          blockText: text,
          color1: color,
          opcode: `dyn_${name}`,
          defaultValue: '',
          onMount,
        };

        registerDynamicField(name, def);

        const shadowType = `${extId}_shadow_${name}`;
        generatedBlocks.set(name, { opcode: def.opcode, blockType, def });

        if (blockFn) {
          blockCodeRegistry.set(def.opcode, blockFn);
        } else {
          if (blockType === BlockType.REPORTER || blockType === BlockType.BOOLEAN) {
            blockCodeRegistry.set(def.opcode, (a) => a.FIELD);
          } else {
            blockCodeRegistry.set(def.opcode, () => {});
          }
        }

        const opcode = def.opcode;
        if (!this[opcode]) {
          this[opcode] = (a, util) => {
            const fn = blockCodeRegistry.get(opcode);
            if (fn) return fn(a, util, runtime, vm);
            return undefined;
          };
        }

        if (Blockly) {
          Blockly.Field.register(`field_${extId}_${name}`, {
            fromJson: () => new FieldDynamicClass('', name),
          });
          Blockly.defineBlocksWithJsonArray([{
            type: shadowType,
            message0: '%1',
            args0: [{ name: `field_${extId}_${name}`, type: `field_${extId}_${name}` }],
            inputsInline: true,
            colour: def.color1,
            ...(blockType === BlockType.REPORTER ? { output: ArgumentType.STRING } : {}),
            ...(blockType === BlockType.BOOLEAN ? { output: ArgumentType.BOOLEAN } : {}),
          }]);
        } else {
          pendingRegistrations.push(() => {
            Blockly.Field.register(`field_${extId}_${name}`, {
              fromJson: () => new FieldDynamicClass('', name),
            });
            Blockly.defineBlocksWithJsonArray([{
              type: shadowType,
              message0: '%1',
              args0: [{ name: `field_${extId}_${name}`, type: `field_${extId}_${name}` }],
              inputsInline: true,
              colour: def.color1,
              ...(blockType === BlockType.REPORTER ? { output: ArgumentType.STRING } : {}),
              ...(blockType === BlockType.BOOLEAN ? { output: ArgumentType.BOOLEAN } : {}),
            }]);
          });
        }

        const existing = savedBlockDefs.findIndex(d => d.name === name);
        const record = {
          _id: existing >= 0 ? savedBlockDefs[existing]._id : `block_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name,
          blockType: String(pick(types, i, 'reporter')).toLowerCase(),
          text,
          html,
          css,
          color,
          jsCode: '',
          blockCode: '',
        };
        if (existing >= 0) savedBlockDefs[existing] = record;
        else savedBlockDefs.push(record);
      }

      persistSavedBlockDefs();
      this._refreshPalette();
    }

    removeField(args) {
      const name = String(args.NAME).trim();
      if (!name) return;
      if (!fieldRegistry.has(name) && !generatedBlocks.has(name)) return;

      fieldRegistry.delete(name);
      generatedBlocks.delete(name);
      delete customFieldTypes[name];

      const opcode = `dyn_${name}`;
      blockCodeRegistry.delete(opcode);

      if (Blockly) {
        const shadowType = `${extId}_shadow_${name}`;
        if (Blockly.Blocks[shadowType]) delete Blockly.Blocks[shadowType];
        try {
          const ws = Blockly.getMainWorkspace();
          if (ws) {
            const allBlocks = ws.getAllBlocks(false);
            for (const b of allBlocks) {
              if (b.type === shadowType) b.dispose(true);
            }
          }
        } catch (e) {}
        const styleNode = document.getElementById(`cfie5-style-${name}`);
        if (styleNode) styleNode.remove();
      }

      if (this[opcode]) delete this[opcode];

      this._refreshPalette();
    }

    listFields() {
      const names = Array.from(fieldRegistry.keys());
      return names.length > 0 ? names.join(', ') : '(empty)';
    }

    clearSaved() {
      savedBlockDefs.length = 0;
      persistSavedBlockDefs();
    }

    _refreshPalette() {
      if (!Blockly) return;
      try {
        runtime.emit('BLOCKINFO_UPDATE', this.getInfo());
        vm.extensionManager.refreshBlocks();
        const ws = Blockly.getMainWorkspace();
        if (ws && ws.getToolbox()) {
          const state = globalThis.ReduxStore?.getState?.();
          const xml = state?.scratchGui?.toolbox?.toolboxXML;
          if (xml) ws.updateToolbox(xml);
        }
      } catch (e) {}
    }
  }

  const inst = (runtime[`ext_${extId}`] = new CFIE5Extension());
  Scratch.extensions.register(inst);
})(Scratch);