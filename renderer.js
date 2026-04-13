// Рендерер плана
class PlanRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;

        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;
        this.dragged = false;

        this.hoveredObject = null;
        this.selectedObject = null;
        this.data = null;

        this._width = 0;
        this._height = 0;

        this.setupEvents();
        this.resize();
    }

    resize() {
        const container = this.canvas.parentElement;
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = container.clientWidth * dpr;
        this.canvas.height = container.clientHeight * dpr;
        this.canvas.style.width = container.clientWidth + 'px';
        this.canvas.style.height = container.clientHeight + 'px';
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this._width = container.clientWidth;
        this._height = container.clientHeight;
        this.render();
    }

    setupEvents() {
        window.addEventListener('resize', () => this.resize());

        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = this.canvas.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;
            const factor = e.deltaY > 0 ? 0.92 : 1.08;
            this.zoomAt(factor, mx, my);
        }, { passive: false });

        this.canvas.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.dragged = false;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
        });

        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            if (this.isDragging) {
                const dx = e.clientX - this.lastMouseX;
                const dy = e.clientY - this.lastMouseY;
                if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.dragged = true;
                this.offsetX += dx;
                this.offsetY += dy;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                this.render();
            } else {
                this.handleHover(mx, my);
            }
        });

        this.canvas.addEventListener('mouseup', (e) => {
            if (!this.dragged) {
                const rect = this.canvas.getBoundingClientRect();
                this.handleClick(e.clientX - rect.left, e.clientY - rect.top);
            }
            this.isDragging = false;
        });

        this.canvas.addEventListener('mouseleave', () => {
            this.isDragging = false;
            this.hideTooltip();
        });

        let lastTouchDist = 0;
        this.canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                this.isDragging = true;
                this.dragged = false;
                this.lastMouseX = e.touches[0].clientX;
                this.lastMouseY = e.touches[0].clientY;
            } else if (e.touches.length === 2) {
                lastTouchDist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
            }
        }, { passive: true });

        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (e.touches.length === 1 && this.isDragging) {
                const dx = e.touches[0].clientX - this.lastMouseX;
                const dy = e.touches[0].clientY - this.lastMouseY;
                if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.dragged = true;
                this.offsetX += dx;
                this.offsetY += dy;
                this.lastMouseX = e.touches[0].clientX;
                this.lastMouseY = e.touches[0].clientY;
                this.render();
            } else if (e.touches.length === 2) {
                const dist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                const rect = this.canvas.getBoundingClientRect();
                const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
                const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
                this.zoomAt(dist / lastTouchDist, cx, cy);
                lastTouchDist = dist;
            }
        }, { passive: false });

        this.canvas.addEventListener('touchend', (e) => {
            if (e.changedTouches.length === 1 && !this.dragged) {
                const rect = this.canvas.getBoundingClientRect();
                this.handleClick(e.changedTouches[0].clientX - rect.left, e.changedTouches[0].clientY - rect.top);
            }
            this.isDragging = false;
        });
    }

    zoomAt(factor, cx, cy) {
        const oldScale = this.scale;
        this.scale = Math.max(0.2, Math.min(6, this.scale * factor));
        const ratio = this.scale / oldScale;
        this.offsetX = cx - (cx - this.offsetX) * ratio;
        this.offsetY = cy - (cy - this.offsetY) * ratio;
        this.render();
    }

    worldToScreen(wx, wy) {
        return {
            x: wx * this.scale * CONFIG.baseScale + this.offsetX,
            y: wy * this.scale * CONFIG.baseScale + this.offsetY
        };
    }

    screenToWorld(sx, sy) {
        return {
            x: (sx - this.offsetX) / (this.scale * CONFIG.baseScale),
            y: (sy - this.offsetY) / (this.scale * CONFIG.baseScale)
        };
    }

    handleHover(mx, my) {
        if (!this.data) return;
        const wp = this.screenToWorld(mx, my);
        const obj = this.findObjectAt(wp.x, wp.y);
        const tooltip = document.getElementById('tooltip');

        if (obj) {
            this.hoveredObject = obj;
            tooltip.textContent = obj.label;
            tooltip.style.left = (mx + 15) + 'px';
            tooltip.style.top = (my - 10) + 'px';
            tooltip.style.display = 'block';
            this.canvas.style.cursor = 'pointer';
        } else {
            this.hoveredObject = null;
            tooltip.style.display = 'none';
            this.canvas.style.cursor = this.isDragging ? 'grabbing' : 'grab';
        }
        this.render();
    }

    hideTooltip() {
        document.getElementById('tooltip').style.display = 'none';
    }

    handleClick(mx, my) {
        if (!this.data) return;
        const wp = this.screenToWorld(mx, my);

        const flower = this.findFlowerAt(wp.x, wp.y);
        if (flower) {
            this.selectedObject = flower;
            if (this.onObjectClick) this.onObjectClick(flower);
            this.render();
            return;
        }

        const obj = this.findObjectAt(wp.x, wp.y);
        this.selectedObject = obj || null;
        if (this.onObjectClick) this.onObjectClick(obj || null);
        this.render();
    }

    findFlowerAt(wx, wy) {
        if (!this.data || !this.data.flowers) return null;
        for (const f of this.data.flowers) {
            const dist = Math.hypot(wx - f.x, wy - f.y);
            if (dist < f.radius + 0.3) return f;
        }
        return null;
    }

    findObjectAt(wx, wy) {
        if (!this.data) return null;
        const all = this.data.objects || [];

        for (let i = all.length - 1; i >= 0; i--) {
            const obj = all[i];
            if (!obj.clickable) continue;

            if (obj.type === 'flowerBed') {
                if (obj.shape === 'ellipse') {
                    const dx = (wx - obj.x) / obj.ellipseRadiusX;
                    const dy = (wy - obj.y) / obj.ellipseRadiusY;
                    if (dx * dx + dy * dy <= 1) return obj;
                } else {
                    if (Math.hypot(wx - obj.x, wy - obj.y) <= obj.radius) return obj;
                }
            } else if (obj.type === 'tree') {
                if (Math.hypot(wx - obj.x, wy - obj.y) <= obj.crownRadius) return obj;
            } else if (obj.type === 'school') {
                if (wx >= obj.x && wx <= obj.x + obj.width && wy >= obj.y && wy <= obj.y + obj.height) return obj;
            } else if (obj.type === 'entrance') {
                if (wx >= obj.x && wx <= obj.x + obj.width && wy >= obj.y && wy <= obj.y + obj.height) return obj;
            } else if (obj.type === 'path') {
                for (let j = 0; j < obj.segments.length - 1; j++) {
                    if (this.distToSegment(wx, wy, obj.segments[j], obj.segments[j + 1]) < obj.width / 2 + 0.5) return obj;
                }
            } else if (obj.type === 'sportsGround' || obj.type === 'bench') {
                if (wx >= obj.x && wx <= obj.x + obj.width && wy >= obj.y && wy <= obj.y + obj.height) return obj;
            }
        }
        return null;
    }

    distToSegment(px, py, p1, p2) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const lenSq = dx * dx + dy * dy;
        if (lenSq === 0) return Math.hypot(px - p1.x, py - p1.y);
        let t = ((px - p1.x) * dx + (py - p1.y) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(px - (p1.x + t * dx), py - (p1.y + t * dy));
    }

    render() {
        const ctx = this.ctx;
        const w = this._width;
        const h = this._height;
        if (!w || !h) return;

        // Фон за пределами участка
        ctx.fillStyle = '#3a5a28';
        ctx.fillRect(0, 0, w, h);

        // Границы участка
        const tl = this.worldToScreen(0, 0);
        const br = this.worldToScreen(CONFIG.plotWidth, CONFIG.plotHeight);

        ctx.fillStyle = CONFIG.colors.grass;
        ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);

        this.drawGrid();
        if (!this.data) return;

        // Дорожки
        for (const path of this.data.paths) this.drawPath(path);

        // Клумбы
        for (const bed of this.data.flowerBeds) this.drawFlowerBed(bed);

        // Цветы
        for (const flower of this.data.flowers) this.drawFlower(flower);

        // Деревья
        for (const tree of this.data.trees) this.drawTree(tree);

        // Школа
        if (this.data.school) this.drawSchool(this.data.school);

        // Вход
        if (this.data.entrance) this.drawEntrance(this.data.entrance);

        // Доп. объекты
        for (const obj of this.data.objects) {
            if (obj.type === 'sportsGround') this.drawSportsGround(obj);
            else if (obj.type === 'bench') this.drawBench(obj);
        }

        // Подсветка выбран
        if (this.selectedObject) this.drawHighlight(this.selectedObject);

        // Масштабная линейка
        this.drawScaleBar();

        // Граница участка
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
    }

    drawGrid() {
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;

        for (let x = 0; x <= CONFIG.plotWidth; x += 5) {
            const p1 = this.worldToScreen(x, 0);
            const p2 = this.worldToScreen(x, CONFIG.plotHeight);
            ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        }
        for (let y = 0; y <= CONFIG.plotHeight; y += 5) {
            const p1 = this.worldToScreen(0, y);
            const p2 = this.worldToScreen(CONFIG.plotWidth, y);
            ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        }
    }

    drawPath(path) {
        const ctx = this.ctx;
        if (path.segments.length < 2) return;

        ctx.strokeStyle = CONFIG.colors.path;
        ctx.lineWidth = path.width * this.scale * CONFIG.baseScale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        const s = this.worldToScreen(path.segments[0].x, path.segments[0].y);
        ctx.moveTo(s.x, s.y);
        for (let i = 1; i < path.segments.length; i++) {
            const p = this.worldToScreen(path.segments[i].x, path.segments[i].y);
            ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();

        ctx.strokeStyle = CONFIG.colors.pathBorder;
        ctx.lineWidth = path.width * this.scale * CONFIG.baseScale + 2;
        ctx.globalCompositeOperation = 'destination-over';
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
    }

    drawFlowerBed(bed) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(bed.x, bed.y);
        const isH = this.hoveredObject === bed;

        const maxR = bed.shape === 'ellipse' ? Math.max(bed.ellipseRadiusX, bed.ellipseRadiusY) : bed.radius;
        const sc = this.scale * CONFIG.baseScale;

        const grad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, maxR * sc);
        grad.addColorStop(0, '#6B8E23');
        grad.addColorStop(0.7, CONFIG.colors.flowerBed);
        grad.addColorStop(1, CONFIG.colors.flowerBedBorder);

        ctx.fillStyle = grad;
        ctx.strokeStyle = isH ? '#FFD700' : CONFIG.colors.flowerBedBorder;
        ctx.lineWidth = isH ? 4 : 2;

        if (bed.shape === 'ellipse') {
            ctx.beginPath();
            ctx.ellipse(pos.x, pos.y, bed.ellipseRadiusX * sc, bed.ellipseRadiusY * sc, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, bed.radius * sc, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
        }
    }

    drawFlower(flower) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(flower.x, flower.y);
        const r = flower.radius * this.scale * CONFIG.baseScale;
        if (r < 0.4) return;

        ctx.fillStyle = flower.color;
        ctx.beginPath(); ctx.arc(pos.x, pos.y, r * 1.5, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#FFD700';
        ctx.beginPath(); ctx.arc(pos.x, pos.y, r * 0.5, 0, Math.PI * 2); ctx.fill();
    }

    drawTree(tree) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(tree.x, tree.y);
        const crownR = tree.crownRadius * this.scale * CONFIG.baseScale;
        const isH = this.hoveredObject === tree;

        ctx.fillStyle = CONFIG.colors.treeTrunk;
        ctx.fillRect(pos.x - crownR * 0.12, pos.y - crownR * 0.1, crownR * 0.24, crownR * 0.6);

        const grad = ctx.createRadialGradient(pos.x - crownR * 0.2, pos.y - crownR * 0.3, 0, pos.x, pos.y - crownR * 0.2, crownR);
        grad.addColorStop(0, '#32CD32');
        grad.addColorStop(0.6, tree.treeType.color);
        grad.addColorStop(1, '#1B5E20');

        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(pos.x, pos.y - crownR * 0.2, crownR, 0, Math.PI * 2); ctx.fill();

        ctx.strokeStyle = isH ? '#FFD700' : '#1B5E20';
        ctx.lineWidth = isH ? 3 : 1;
        ctx.stroke();
    }

    drawSchool(school) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(school.x, school.y);
        const w = school.width * this.scale * CONFIG.baseScale;
        const h = school.height * this.scale * CONFIG.baseScale;
        const isH = this.hoveredObject === school;

        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(pos.x + 5, pos.y + 5, w, h);

        ctx.fillStyle = CONFIG.colors.schoolBuilding;
        ctx.fillRect(pos.x, pos.y, w, h);

        ctx.fillStyle = CONFIG.colors.schoolRoof;
        ctx.beginPath();
        ctx.moveTo(pos.x - 5, pos.y);
        ctx.lineTo(pos.x + w / 2, pos.y - 15);
        ctx.lineTo(pos.x + w + 5, pos.y);
        ctx.fill();

        ctx.fillStyle = CONFIG.colors.schoolWindow;
        const rows = school.floors;
        const cols = Math.max(2, Math.floor(w / 25));
        const ww = 12, wh = 15;
        const sx = (w - cols * ww) / (cols + 1);
        const sy = (h - rows * wh) / (rows + 1);

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                ctx.fillRect(pos.x + sx + c * (ww + sx), pos.y + sy + r * (wh + sy), ww, wh);
            }
        }

        ctx.strokeStyle = isH ? '#FFD700' : '#4E342E';
        ctx.lineWidth = isH ? 3 : 2;
        ctx.strokeRect(pos.x, pos.y, w, h);

        ctx.fillStyle = '#fff';
        ctx.font = `bold ${Math.max(10, 12 * this.scale)}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('ШКОЛА', pos.x + w / 2, pos.y + h / 2 + 4);
    }

    drawEntrance(entrance) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(entrance.x, entrance.y);
        const w = entrance.width * this.scale * CONFIG.baseScale;
        const h = entrance.height * this.scale * CONFIG.baseScale;
        const isH = this.hoveredObject === entrance;

        ctx.fillStyle = CONFIG.colors.entrance;
        ctx.fillRect(pos.x, pos.y, w, h);

        ctx.strokeStyle = isH ? '#FFD700' : CONFIG.colors.entranceBorder;
        ctx.lineWidth = isH ? 3 : 2;
        ctx.strokeRect(pos.x, pos.y, w, h);

        ctx.fillStyle = CONFIG.colors.entranceBorder;
        ctx.beginPath();
        ctx.moveTo(pos.x + w / 2 - 8, pos.y + h + 12);
        ctx.lineTo(pos.x + w / 2, pos.y + h + 3);
        ctx.lineTo(pos.x + w / 2 + 8, pos.y + h + 12);
        ctx.fill();

        ctx.fillStyle = '#000';
        ctx.font = `bold ${Math.max(10, 11 * this.scale)}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('ВХОД', pos.x + w / 2, pos.y + h / 2 + 4);
    }

    drawSportsGround(obj) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(obj.x, obj.y);
        const w = obj.width * this.scale * CONFIG.baseScale;
        const h = obj.height * this.scale * CONFIG.baseScale;

        ctx.fillStyle = CONFIG.colors.sportsGround;
        ctx.fillRect(pos.x, pos.y, w, h);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(pos.x + 5, pos.y + 5, w - 10, h - 10);
        ctx.beginPath();
        ctx.arc(pos.x + w / 2, pos.y + h / 2, Math.min(w, h) * 0.2, 0, Math.PI * 2);
        ctx.stroke();
    }

    drawBench(obj) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(obj.x, obj.y);
        const w = obj.width * this.scale * CONFIG.baseScale;
        const h = obj.height * this.scale * CONFIG.baseScale;
        ctx.fillStyle = CONFIG.colors.bench;
        ctx.fillRect(pos.x, pos.y, w, h);
        ctx.strokeStyle = '#4E342E';
        ctx.lineWidth = 1;
        ctx.strokeRect(pos.x, pos.y, w, h);
    }

    drawHighlight(obj) {
        const ctx = this.ctx;
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 5]);
        const sc = this.scale * CONFIG.baseScale;

        if (obj.type === 'flowerBed') {
            const pos = this.worldToScreen(obj.x, obj.y);
            ctx.beginPath();
            if (obj.shape === 'ellipse') {
                ctx.ellipse(pos.x, pos.y, obj.ellipseRadiusX * sc + 5, obj.ellipseRadiusY * sc + 5, 0, 0, Math.PI * 2);
            } else {
                ctx.arc(pos.x, pos.y, obj.radius * sc + 5, 0, Math.PI * 2);
            }
            ctx.stroke();
        } else if (obj.type === 'tree') {
            const pos = this.worldToScreen(obj.x, obj.y);
            ctx.beginPath();
            ctx.arc(pos.x, pos.y - obj.crownRadius * sc * 0.2, obj.crownRadius * sc + 5, 0, Math.PI * 2);
            ctx.stroke();
        } else if (obj.type === 'school' || obj.type === 'entrance' || obj.type === 'sportsGround' || obj.type === 'bench') {
            const pos = this.worldToScreen(obj.x, obj.y);
            ctx.strokeRect(pos.x - 5, pos.y - 5, obj.width * sc + 10, obj.height * sc + 10);
        } else if (obj.type === 'path') {
            ctx.beginPath();
            const s = this.worldToScreen(obj.segments[0].x, obj.segments[0].y);
            ctx.moveTo(s.x, s.y);
            for (let i = 1; i < obj.segments.length; i++) {
                const p = this.worldToScreen(obj.segments[i].x, obj.segments[i].y);
                ctx.lineTo(p.x, p.y);
            }
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = obj.width * sc + 6;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
        }

        ctx.setLineDash([]);
    }

    drawScaleBar() {
        const ctx = this.ctx;
        const barM = 10;
        const barPx = barM * this.scale * CONFIG.baseScale;
        const x = this._width - 120;
        const y = this._height - 30;

        ctx.fillStyle = '#fff';
        ctx.fillRect(x, y, barPx, 4);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, barPx, 4);

        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`${barM}м`, x + barPx / 2, y - 8);
    }
}
