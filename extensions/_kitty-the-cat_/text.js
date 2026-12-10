
/*
 * TextVision 0.4
 * Live Drawable Capture Edition
 *
 * Features:
 * - Live stage capture
 * - Per-drawable compositing
 * - RGB ASCII rendering
 * - Adjustable ASCII size
 * - Custom character ramp
 * - Reset settings
 * - Reduced default processing load
 *
 * No VM source modifications.
 * No sprite visibility flicker.
 */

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

    if (
        typeof renderer.extractDrawableScreenSpace !== 'function'
    ) {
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

        STAGE_WIDTH: 480,

        STAGE_HEIGHT: 360,

        MIN_COLUMNS: 20,

        MAX_COLUMNS: 180
    };

    const CONFIG = {
        COLUMNS: DEFAULTS.COLUMNS,
        CHARACTERS: DEFAULTS.CHARACTERS,
        COLOR: DEFAULTS.COLOR,
        FONT: DEFAULTS.FONT,
        BACKGROUND: DEFAULTS.BACKGROUND,
        FPS: DEFAULTS.FPS,
        STAGE_WIDTH: DEFAULTS.STAGE_WIDTH,
        STAGE_HEIGHT: DEFAULTS.STAGE_HEIGHT
    };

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

        capture(excludedDrawableId) {
            const glCanvas = renderer.canvas;

            if (!glCanvas) {
                throw new Error('Renderer canvas unavailable.');
            }

            const rect = glCanvas.getBoundingClientRect();

            const width = Math.max(1, Math.round(rect.width));
            const height = Math.max(1, Math.round(rect.height));

            if (!rect.width || !rect.height) {
                throw new Error('Invalid stage dimensions.');
            }

            this.resize(width, height);

            const ctx = this.context;

            ctx.clearRect(0, 0, width, height);

            const drawList = renderer._drawList;

            if (!Array.isArray(drawList)) {
                throw new Error('Renderer draw list unavailable.');
            }

            const scaleX = width / rect.width;
            const scaleY = height / rect.height;

            const drawableIds = drawList.slice();

            for (const drawableId of drawableIds) {
                if (drawableId === excludedDrawableId) {
                    continue;
                }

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

                this.tempContext.putImageData(
                    imageData,
                    0,
                    0
                );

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

            // Approximate monospace character aspect ratio.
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

            // Output canvas.
            this.outputCanvas.width = width;
            this.outputCanvas.height = height;

            const ctx = this.outputContext;

            ctx.clearRect(0, 0, width, height);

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

            const ramp = CONFIG.CHARACTERS;

            // Convert pixels to characters.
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
            this.drawableId = null;
            this.skinId = null;
            this.active = false;
        }

        getResolution(canvas) {
            return canvas.width / CONFIG.STAGE_WIDTH;
        }

        getRotationCenter(canvas, resolution) {
            return [
                canvas.width / (2 * resolution),
                canvas.height / (2 * resolution)
            ];
        }

        create(canvas) {
            if (this.active) {
                this.destroy();
            }

            const required = [
                'createBitmapSkin',
                'createDrawable',
                'updateDrawableSkinId',
                'updateDrawableProperties',
                'destroyDrawable',
                'destroySkin'
            ];

            for (const name of required) {
                if (typeof renderer[name] !== 'function') {
                    throw new Error(
                        `Missing renderer method: ${name}`
                    );
                }
            }

            const resolution = this.getResolution(canvas);

            const rotationCenter = this.getRotationCenter(
                canvas,
                resolution
            );

            this.skinId = renderer.createBitmapSkin(
                canvas,
                resolution,
                rotationCenter
            );

            this.drawableId = renderer.createDrawable('sprite');

            renderer.updateDrawableSkinId(
                this.drawableId,
                this.skinId
            );

            renderer.updateDrawableProperties(
                this.drawableId,
                {
                    position: [0, 0],
                    scale: [100, 100],
                    visible: true
                }
            );

            this.active = true;

            renderer.draw();
        }

        update(canvas) {
            if (!this.active || this.skinId === null) {
                this.create(canvas);
                return;
            }

            if (typeof renderer.updateBitmapSkin !== 'function') {
                throw new Error(
                    'Renderer updateBitmapSkin unavailable.'
                );
            }

            const resolution = this.getResolution(canvas);

            const rotationCenter = this.getRotationCenter(
                canvas,
                resolution
            );

            renderer.updateBitmapSkin(
                this.skinId,
                canvas,
                resolution,
                rotationCenter
            );

            renderer.draw();
        }

        destroy() {
            if (!this.active) {
                return;
            }

            try {
                renderer.destroyDrawable(this.drawableId);
            } catch (error) {
                console.warn(
                    '[TextVision] Drawable cleanup:',
                    error
                );
            }

            try {
                renderer.destroySkin(this.skinId);
            } catch (error) {
                console.warn(
                    '[TextVision] Skin cleanup:',
                    error
                );
            }

            this.drawableId = null;
            this.skinId = null;
            this.active = false;

            renderer.draw();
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
            const source = this.compositor.capture(
                this.display.drawableId
            );

            const output = this.converter.convert(source);

            this.display.update(output);
        }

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

        setCharacters(value) {
            let characters = String(value ?? '');

            if (!characters.length) {
                characters = DEFAULTS.CHARACTERS;
            }

            // Avoid an excessively large character ramp.
            characters = Array.from(characters)
                .slice(0, 100)
                .join('');

            if (characters.length < 2) {
                characters = DEFAULTS.CHARACTERS;
            }

            CONFIG.CHARACTERS = characters;

            console.log(
                '[TextVision] Character set updated:',
                characters
            );
        }

        resetSettings() {
            CONFIG.COLUMNS = DEFAULTS.COLUMNS;
            CONFIG.CHARACTERS = DEFAULTS.CHARACTERS;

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

    console.log('[TextVision] Version 0.4 loaded.');

})(Scratch);
