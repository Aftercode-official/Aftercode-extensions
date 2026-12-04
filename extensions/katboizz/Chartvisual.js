// Name: Chart Visual
// ID: chartvisual
// Description: Visualize data in charts and graphs like Excel.
// By: katboizz <https://scratch.mit.edu/users/katboizz/>
// License: MIT
(function (Scratch) {
    'use strict';

    const vm = Scratch.vm;
    const runtime = vm.runtime;
    const renderer = runtime.renderer;
    const gl = renderer._gl;

    let data = [10, 20, 30, 15, 25];
    let type = "bar";
    let targetData = [10, 20, 30, 15, 25];
    let currentData = [10, 20, 30, 15, 25];
    let animSpeed = 0.12; 
    let enabled = true;
    let chartX = 0;
    let chartY = 0;

    
    const vs = `
        attribute vec2 a_position;
        uniform vec2 u_resolution;

        void main() {
            vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
            gl_Position = vec4(clip * vec2(1.0, -1.0), 0, 1);
        }
    `;

    const fs = `
        precision mediump float;
        uniform vec4 u_color;
        void main() {
            gl_FragColor = u_color;
        }
    `;

    function compile(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
    }

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(program);

    const posLoc = gl.getAttribLocation(program, "a_position");
    const resLoc = gl.getUniformLocation(program, "u_resolution");
    const colorLoc = gl.getUniformLocation(program, "u_color");
    const sharedBuffer = gl.createBuffer();
    function drawRect(x, y, w, h, color) {
        const vertices = new Float32Array([
            x, y,
            x + w, y,
            x, y + h,
            x + w, y + h
        ]);

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, sharedBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

        gl.useProgram(program);

        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        gl.uniform2f(resLoc, renderer.canvas.width, renderer.canvas.height);
        gl.uniform4fv(colorLoc, color);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

   function drawBar() {
    const w = renderer.canvas.width;
    const h = renderer.canvas.height;

    const max = Math.max(...currentData);
    let cachedMax = 1;
    const barW = w / currentData.length;

    for (let i = 0; i < currentData.length; i++) {
        const value = currentData[i] / max;
        const bh = value * (h * 0.6);

        const x = chartX + i * barW;
        const y = chartY + (h - bh);

        drawRect(x, y, barW * 0.7, bh, [0.2, 0.8, 1, 1]);
    }
}

   function drawLine() {
    const w = renderer.canvas.width;
    const h = renderer.canvas.height;

    const max = Math.max(...currentData);
    let cachedMax = 1;
    const step = w / (currentData.length - 1);

    let prevX = 0;
    let prevY = 0;

    for (let i = 0; i < currentData.length; i++) {
        const value = currentData[i] / max;

        const x = chartX + i * step;
        const y = chartY + (h - value * (h * 0.6));

        if (i > 0) {
            drawLineSegment(
                prevX,
                prevY,
                x,
                y,
                [1, 0.6, 0.2, 1]
            );
        }

        prevX = x;
        prevY = y;
    }
}
function drawLineSegment(x1, y1, x2, y2, color) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const angle = Math.atan2(dy, dx);

    const sin = Math.sin(angle);
    const cos = Math.cos(angle);

    const thickness = 3;

    const vertices = new Float32Array([
        x1 - sin * thickness, y1 + cos * thickness,
        x1 + sin * thickness, y1 - cos * thickness,
        x2 - sin * thickness, y2 + cos * thickness,
        x2 + sin * thickness, y2 - cos * thickness
    ]);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sharedBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    gl.useProgram(program);

    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.uniform2f(resLoc, renderer.canvas.width, renderer.canvas.height);
    gl.uniform4fv(colorLoc, color);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function drawPie() {
    const cx = chartX + renderer.canvas.width / 2;
    const cy = chartY + renderer.canvas.height / 2;

    const radius = Math.min(
        renderer.canvas.width,
        renderer.canvas.height
    ) * 0.3;

    const total = currentData.reduce((a, b) => a + b, 0);

    let startAngle = 0;

    for (let i = 0; i < currentData.length; i++) {
        const slice = (currentData[i] / total) * Math.PI * 2;

        const color = [
            (i * 70 % 255) / 255,
            (i * 130 % 255) / 255,
            (i * 200 % 255) / 255,
            1
        ];

        drawPieSlice(
            cx,
            cy,
            radius,
            startAngle,
            startAngle + slice,
            color
        );

        startAngle += slice;
    }
}
function drawPieSlice(cx, cy, r, start, end, color) {
    const segments = 30;
    const vertices = [cx, cy];

    for (let i = 0; i <= segments; i++) {
        const t = start + (i / segments) * (end - start);
        vertices.push(
            cx + Math.cos(t) * r,
            cy + Math.sin(t) * r
        );
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sharedBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    gl.useProgram(program);

    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.uniform2f(resLoc, renderer.canvas.width, renderer.canvas.height);
    gl.uniform4fv(colorLoc, color);

    gl.drawArrays(gl.TRIANGLE_FAN, 0, vertices.length / 2);
}
function updateAnimation() {
    const len = targetData.length;

    if (currentData.length !== len) {
        currentData = targetData.slice();
        return;
    }

    for (let i = 0; i < len; i++) {
        currentData[i] += (targetData[i] - currentData[i]) * animSpeed;
    }
}
    const oldStageRender = renderer._drawStage || renderer.draw;

    function renderChart() {
    if (!enabled) return;

    const canvasW = renderer.canvas.width;
    const canvasH = renderer.canvas.height;

    if (
        chartX < -canvasW ||
        chartX > canvasW * 2 ||
        chartY < -canvasH ||
        chartY > canvasH * 2
    ) {
        return;
    }

    updateAnimation();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    if (type === "bar") {
        drawBar();
    } else if (type === "line") {
        drawLine();
    } else if (type === "pie") {
        drawPie();
    }
}

    function hookedRender() {
        
        const result = oldStageRender.call(renderer);

       
        renderChart();

        return result;
    }

    
    if (renderer._drawStage) {
        renderer._drawStage = hookedRender;
    } else {
        renderer.draw = hookedRender;
    }

  
    let loopRunning = true;

    function loop() {
        if (loopRunning) {
            renderer.dirty = true;
            requestAnimationFrame(loop);
        }
    }
    loop();


    class ChartVisual {

        getInfo() {
            return {
                id: "chartvisual",
                name: "chart visual",
                blocks: [
                    {
                        opcode: "setData",
                        blockType: Scratch.BlockType.COMMAND,
                        text: "set chart data [DATA]",
                        arguments: {
                            DATA: { type: Scratch.ArgumentType.STRING, defaultValue: "10,20,30,40" }
                        }
                    },
                    {
                        opcode: "setType",
                        blockType: Scratch.BlockType.COMMAND,
                        text: "set chart type [TYPE]",
                        arguments: {
                            TYPE: {
                                menu: "types",
                                defaultValue: "bar"
                            }
                        }
                    },
                    "---",
                    {
                        opcode: "startChart",
                        blockType: Scratch.BlockType.COMMAND,
                        text: "start show chart"
                    },
                    {
                        opcode: "stopChart",
                        blockType: Scratch.BlockType.COMMAND,
                        text: "stop show chart"
                    },
                    {
                        opcode: "setPosition",
                        blockType: Scratch.BlockType.COMMAND,
                        text: "set chart position x [X] y [Y]",
                        arguments: {
                            X: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
                            Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 }
                        }
                    }
                ],
                menus: {
                   types: {
                        acceptReporters: true,
                        items: ["bar", "line", "pie"]
                        
                    }
                }
            };
        }

       setData(args) {
    let cachedMax = 1;
    const newData = args.DATA.split(",").map(n => Number(n));

    targetData = newData;

            
            if (currentData.length !== newData.length) {
                currentData = newData.slice();
            }
        }

        setType(args) {
            type = args.TYPE;
        }

        startChart() {
            enabled = true;
        }

        stopChart() {
            enabled = false;
            renderer.dirty = true;
        }

        setPosition(args) {
            chartX = Number(args.X);
            chartY = Number(args.Y);
        }
    }

    Scratch.extensions.register(new ChartVisual());

})(Scratch);

