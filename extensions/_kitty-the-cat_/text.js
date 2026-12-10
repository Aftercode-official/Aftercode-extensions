// Name: Text Vision 0.5
// ID: textvision
// Description: Live ASCII Stage Renderer
// By: _kitty_the_cat <https://scratch.mit.edu/users/_kitty_the_cat_/>
// License: MIT

(function (Scratch) {
    'use strict';

    // ==================================================
    // INITIALIZATION
    // ==================================================

    if (!Scratch || !Scratch.extensions) {
        throw new Error('[TextVision] Scratch API unavailable.');
    }

    const vm = Scratch.vm || window.vm;
    const renderer = vm && vm.renderer;

    if (!vm || !renderer) {
        throw new Error('[TextVision] Renderer unavailable.');
    }

    if (typeof renderer.extractDrawableScreenSpace !== 'function') {
        throw new Error(
            '[TextVision] extractDrawableScreenSpace unavailable.'
        );
    }

    // ==================================================
    // CONFIGURATION
    // ==================================================

    const DEFAULTS = {
        COLUMNS: 70,
        CHARACTERS: '@#W$987654321*+=-:. ',
        COLOR: true,
        FONT: 'monospace',
        BACKGROUND: '#000000',
        FPS: 15,
        MIN_COLUMNS: 20,
        MAX_COLUMNS: 180
    };

    const CONFIG = {
        COLUMNS: DEFAULTS.COLUMNS,
        CHARACTERS: DEFAULTS.CHARACTERS,
        COLOR: DEFAULTS.COLOR,
        FONT: DEFAULTS.FONT,
        BACKGROUND: DEFAULTS.BACKGROUND,
        FPS: DEFAULTS.FPS
    };

    // ==================================================
    // RENDERER REFRESH
    // ==================================================

    function forceRendererUpdate() {
        try {
            renderer.dirty = true;

            if (typeof renderer.draw === 'function') {
                renderer.draw();
            }
        } catch (error) {
            console.warn(
                '[TextVision] Renderer refresh failed:',
                error
            );
        }
    }

    // ==================================================
    // STAGE COMPOSITOR
    // ==================================================

    class StageCompositor {
        constructor() {
            this.canvas = document.createElement('canvas');

            this.context = this.canvas.getContext('2d', {
                alpha: true,
                willReadFrequently: true
            });

            this.tempCanvas = document.createElement('canvas');

            this.tempContext = this.tempCanvas.getContext('2d', {
                alpha: true
            });
        }

        resize(width, height) {
            if (
                this.canvas.width !== width ||
                this.canvas.height !== height
            ) {
                this.canvas.width = width;
                this.canvas.height = height;
            }
        }

        capture() {
            const glCanvas = renderer.canvas;

            if (!glCanvas) {
                throw new Error('Renderer canvas unavailable.');
            }

            const rect = glCanvas.getBoundingClientRect();

            if (!rect.width || !rect.height) {
                throw new Error('Invalid stage dimensions.');
            }

            const width = Math.max(1, Math.round(rect.width));
            const height = Math.max(1, Math.round(rect.height));

            this.resize(width, height);

            const ctx = this.context;

            ctx.clearRect(0, 0, width, height);

            const drawList = renderer._drawList;

            if (
                !drawList ||
                typeof drawList[Symbol.iterator] !== 'function'
            ) {
                throw new Error('Renderer draw list unavailable.');
            }

            const scaleX = width / rect.width;
            const scaleY = height / rect.height;

            const drawableIds = Array.from(drawList);

            for (const drawableId of drawableIds) {
                const drawable = renderer._allDrawables[drawableId];

                if (!drawable) {
                    continue;
                }

                if (
                    typeof drawable.getVisible === 'function' &&
                    !drawable.getVisible()
                ) {
                    continue;
                }

                let result;

                try {
                    result = renderer.extractDrawableScreenSpace(
                        drawableId
                    );
                } catch (error) {
                    continue;
                }

                if (!result || !result.imageData) {
                    continue;
                }

                const imageData = result.imageData;

                if (!imageData.width || !imageData.height) {
                    continue;
                }

                if (
                    this.tempCanvas.width !== imageData.width ||
                    this.tempCanvas.height !== imageData.height
                ) {
                    this.tempCanvas.width = imageData.width;
                    this.tempCanvas.height = imageData.height;
                }

                this.tempContext.putImageData(imageData, 0, 0);

                ctx.drawImage(
                    this.tempCanvas,
                    result.x * scaleX,
                    result.y * scaleY,
                    result.width * scaleX,
                    result.height * scaleY
                );
            }

            return this.canvas;
        }
    }

    // ==================================================
    // TEXT CONVERTER
    // ==================================================

    class TextConverter {
        constructor() {
            this.sourceCanvas = document.createElement('canvas');

            this.sourceContext = this.sourceCanvas.getContext('2d', {
                willReadFrequently: true
            });

            this.outputCanvas = document.createElement('canvas');

            this.outputContext = this.outputCanvas.getContext('2d');
        }

        convert(source) {
            const width = source.width;
            const height = source.height;

            if (!width || !height) {
                throw new Error('Invalid source dimensions.');
            }

            const columns = CONFIG.COLUMNS;

            const cellWidth = width / columns;
            const cellHeight = cellWidth / 0.6;

            const rows = Math.max(
                1,
                Math.floor(height / cellHeight)
            );

            // Downsample source.
            this.sourceCanvas.width = columns;
            this.sourceCanvas.height = rows;

            const sourceContext = this.sourceContext;

            sourceContext.clearRect(
                0,
                0,
                columns,
                rows
            );

            sourceContext.drawImage(
                source,
                0,
                0,
                columns,
                rows
            );

            const pixels = sourceContext.getImageData(
                0,
                0,
                columns,
                rows
            ).data;

            // Prepare output.
            this.outputCanvas.width = width;
            this.outputCanvas.height = height;

            const ctx = this.outputContext;

            ctx.clearRect(0, 0, width, height);

            // Background color.
            ctx.fillStyle = CONFIG.BACKGROUND;

            ctx.fillRect(
                0,
                0,
                width,
                height
            );

            ctx.font = `${cellHeight}px ${CONFIG.FONT}`;
            ctx.textBaseline = 'top';
            ctx.textAlign = 'left';

            const ramp = Array.from(CONFIG.CHARACTERS);

            if (ramp.length < 2) {
                throw new Error('Character ramp is too short.');
            }

            // Convert pixels into ASCII characters.
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < columns; x++) {
                    const index = (y * columns + x) * 4;

                    const r = pixels[index];
                    const g = pixels[index + 1];
                    const b = pixels[index + 2];
                    const a = pixels[index + 3];

                    if (a < 20) {
                        continue;
                    }

                    const brightness =
                        0.299 * r +
                        0.587 * g +
                        0.114 * b;

                    const normalized = Math.max(
                        0,
                        Math.min(1, (brightness - 20) / 235)
                    );

                    const adjusted = Math.pow(
                        normalized,
                        0.85
                    );

                    const charIndex = Math.max(
                        0,
                        Math.min(
                            ramp.length - 1,
                            Math.round(
                                (1 - adjusted) * (ramp.length - 1)
                            )
                        )
                    );

                    const character = ramp[charIndex];

                    // Do not draw spaces.
                    if (character === ' ') {
                        continue;
                    }

                    ctx.fillStyle = CONFIG.COLOR
                        ? `rgb(${r},${g},${b})`
                        : '#ffffff';

                    ctx.fillText(
                        character,
                        x * cellWidth,
                        y * cellHeight
                    );
                }
            }

            return this.outputCanvas;
        }
    }

    // ==================================================
    // TEXTVISION DISPLAY
    // ==================================================

    class TextVisionDisplay {
        constructor() {
            this.canvas = null;
            this.context = null;
            this.active = false;
        }

        create() {
            if (this.active) {
                return;
            }

            const canvas = document.createElement('canvas');

            canvas.width = 1;
            canvas.height = 1;

            const context = canvas.getContext('2d', {
                alpha: false
            });

            if (!context) {
                throw new Error(
                    'Could not create display context.'
                );
            }

            // Overlay does not intercept mouse interaction.
            canvas.style.position = 'fixed';
            canvas.style.display = 'block';
            canvas.style.pointerEvents = 'none';
            canvas.style.userSelect = 'none';
            canvas.style.webkitUserSelect = 'none';
            canvas.style.margin = '0';
            canvas.style.padding = '0';
            canvas.style.border = '0';
            canvas.style.zIndex = '9999';
            canvas.style.overflow = 'hidden';

            canvas.setAttribute('aria-hidden', 'true');

            document.body.appendChild(canvas);

            this.canvas = canvas;
            this.context = context;
            this.active = true;

            this.updatePosition();

            console.log('[TextVision] Display created.');
        }

        updatePosition() {
            if (!this.active || !this.canvas) {
                return;
            }

            const glCanvas = renderer.canvas;

            if (!glCanvas) {
                return;
            }

            const rect = glCanvas.getBoundingClientRect();

            if (!rect.width || !rect.height) {
                this.canvas.style.display = 'none';
                return;
            }

            this.canvas.style.display = 'block';

            this.canvas.style.left = `${rect.left}px`;
            this.canvas.style.top = `${rect.top}px`;

            this.canvas.style.width = `${rect.width}px`;
            this.canvas.style.height = `${rect.height}px`;
        }

        update(source) {
            if (!this.active) {
                this.create();
            }

            if (!this.canvas || !this.context) {
                return;
            }

            const width = source.width;
            const height = source.height;

            if (
                this.canvas.width !== width ||
                this.canvas.height !== height
            ) {
                this.canvas.width = width;
                this.canvas.height = height;
            }

            this.updatePosition();

            this.context.drawImage(
                source,
                0,
                0,
                width,
                height
            );
        }

        destroy() {
            if (!this.active) {
                return;
            }

            if (this.canvas) {
                this.canvas.remove();
            }

            this.canvas = null;
            this.context = null;
            this.active = false;

            forceRendererUpdate();

            console.log('[TextVision] Display destroyed.');
        }
    }

    // ==================================================
    // STAGE CAPTURE CONTROLLER
    // ==================================================

    class StageCapture {
        constructor() {
            this.compositor = new StageCompositor();
            this.converter = new TextConverter();
            this.display = new TextVisionDisplay();

            this.enabled = false;
            this.running = false;

            this.animationFrame = null;
            this.lastFrameTime = 0;

            this.frameInterval = 1000 / CONFIG.FPS;

            this.generation = 0;
        }

        enable() {
            if (this.enabled) {
                return;
            }

            this.enabled = true;
            this.running = true;

            this.generation++;
            this.lastFrameTime = 0;

            this.display.create();

            console.log('[TextVision] Live mode enabled.');

            this.loop(this.generation);
        }

        loop(generation) {
            if (
                !this.enabled ||
                !this.running ||
                generation !== this.generation
            ) {
                return;
            }

            this.animationFrame = requestAnimationFrame(
                timestamp => {
                    this.loopFrame(timestamp, generation);
                }
            );
        }

        loopFrame(timestamp, generation) {
            if (
                !this.enabled ||
                generation !== this.generation
            ) {
                return;
            }

            if (
                timestamp - this.lastFrameTime >=
                this.frameInterval
            ) {
                this.lastFrameTime = timestamp;

                try {
                    this.update();
                } catch (error) {
                    console.error(
                        '[TextVision] Update error:',
                        error
                    );

                    this.disable();
                    return;
                }
            }

            this.loop(generation);
        }

        update() {
            const source = this.compositor.capture();

            const output = this.converter.convert(source);

            this.display.update(output);
        }

        // Set ASCII columns.
        setColumns(value) {
            let columns = Number(value);

            if (!Number.isFinite(columns)) {
                columns = DEFAULTS.COLUMNS;
            }

            columns = Math.round(columns);

            columns = Math.max(
                DEFAULTS.MIN_COLUMNS,
                Math.min(DEFAULTS.MAX_COLUMNS, columns)
            );

            CONFIG.COLUMNS = columns;

            console.log(
                `[TextVision] ASCII size: ${columns}`
            );
        }

        // Set ASCII characters.
        setCharacters(value) {
            let characters = String(value ?? '');

            if (!characters.length) {
                characters = DEFAULTS.CHARACTERS;
            }

            characters = Array.from(characters)
                .slice(0, 100)
                .join('');

            if (Array.from(characters).length < 2) {
                characters = DEFAULTS.CHARACTERS;
            }

            CONFIG.CHARACTERS = characters;

            console.log(
                '[TextVision] Character set updated:',
                characters
            );
        }

        // Set background color.
        setBackground(value) {
            const color = String(
                value || DEFAULTS.BACKGROUND
            ).trim();

            CONFIG.BACKGROUND = color;

            console.log(
                '[TextVision] Background color:',
                color
            );
        }

        // Reset settings.
        resetSettings() {
            CONFIG.COLUMNS = DEFAULTS.COLUMNS;
            CONFIG.CHARACTERS = DEFAULTS.CHARACTERS;
            CONFIG.BACKGROUND = DEFAULTS.BACKGROUND;

            console.log('[TextVision] Settings reset.');
        }

        disable() {
            if (!this.enabled && !this.running) {
                return;
            }

            this.enabled = false;
            this.running = false;

            this.generation++;

            if (this.animationFrame !== null) {
                cancelAnimationFrame(this.animationFrame);
                this.animationFrame = null;
            }

            this.display.destroy();

            console.log('[TextVision] Live mode disabled.');
        }

        toggle() {
            if (this.enabled) {
                this.disable();
            } else {
                this.enable();
            }
        }

        isEnabled() {
            return this.enabled;
        }

        getColumns() {
            return CONFIG.COLUMNS;
        }

        getCharacters() {
            return CONFIG.CHARACTERS;
        }
    }

    // ==================================================
    // EXTENSION BLOCKS
    // ==================================================

    const controller = new StageCapture();

    class TextVisionExtension {
        getInfo() {
            return {
                id: 'textvision',

                name: 'TextVision',

                color1: '#2878C8',
                color2: '#1D5FA3',
                color3: '#164B82',

                blocks: [
                    {
                        opcode: 'enable',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'bật TextVision'
                    },

                    {
                        opcode: 'disable',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'tắt TextVision'
                    },

                    {
                        opcode: 'toggle',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'chuyển đổi TextVision'
                    },

                    {
                        opcode: 'isEnabled',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: 'TextVision đang bật?'
                    },

                    '---',

                    {
                        opcode: 'setColumns',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'đặt kích thước ASCII thành [COLUMNS]',
                        arguments: {
                            COLUMNS: {
                                type: Scratch.ArgumentType.NUMBER,
                                defaultValue: 70
                            }
                        }
                    },

                    {
                        opcode: 'setCharacters',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'đặt bộ ký tự thành [CHARS]',
                        arguments: {
                            CHARS: {
                                type: Scratch.ArgumentType.STRING,
                                defaultValue: DEFAULTS.CHARACTERS
                            }
                        }
                    },

                    {
                        opcode: 'setBackground',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'đặt màu nền TextVision thành [COLOR]',
                        arguments: {
                            COLOR: {
                                type: Scratch.ArgumentType.COLOR,
                                defaultValue: DEFAULTS.BACKGROUND
                            }
                        }
                    },

                    {
                        opcode: 'resetSettings',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'khôi phục cài đặt TextVision'
                    },

                    '---',

                    {
                        opcode: 'getColumns',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'kích thước ASCII'
                    },

                    {
                        opcode: 'getCharacters',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'bộ ký tự ASCII'
                    }
                ]
            };
        }

        enable() {
            controller.enable();
        }

        disable() {
            controller.disable();
        }

        toggle() {
            controller.toggle();
        }

        isEnabled() {
            return controller.isEnabled();
        }

        setColumns(args) {
            controller.setColumns(args.COLUMNS);
        }

        setCharacters(args) {
            controller.setCharacters(args.CHARS);
        }

        setBackground(args) {
            controller.setBackground(args.COLOR);
        }

        resetSettings() {
            controller.resetSettings();
        }

        getColumns() {
            return controller.getColumns();
        }

        getCharacters() {
            return controller.getCharacters();
        }
    }

    // ==================================================
    // REGISTER
    // ==================================================

    Scratch.extensions.register(
        new TextVisionExtension()
    );

    console.log('[TextVision] Version 0.5 loaded.');

})(Scratch);
