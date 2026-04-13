// Рендерер плана
class PlanRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // Параметры зума и панорамирования
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        
        // Для drag
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;
        
        // Подсвеченный объект
        this.hoveredObject = null;
        
        // Выбранный объект
        this.selectedObject = null;
        
        this.setupEvents();
        this.resize();
    }
    
    resize() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        this.render();
    }
    
    setupEvents() {
        window.addEventListener('resize', () => this.resize());
        
        // Zoom колёсиком мыши
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            this.zoomAt(zoomFactor, mouseX, mouseY);
        });
        
        // Drag
        this.canvas.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const dx = e.clientX - this.lastMouseX;
                const dy = e.clientY - this.lastMouseY;
                this.offsetX += dx;
                this.offsetY += dy;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                this.render();
            } else {
                this.handleHover(e);
            }
        });
        
        this.canvas.addEventListener('mouseup', (e) => {
            if (!this.isDragging) {
                this.handleClick(e);
            }
            this.isDragging = false;
        });
        
        this.canvas.addEventListener('mouseleave', () => {
            this.isDragging = false;
        });
        
        // Touch events для мобильных
        let lastTouchDist = 0;
        
        this.canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                this.isDragging = true;
                this.lastMouseX = e.touches[0].clientX;
                this.lastMouseY = e.touches[0].clientY;
            } else if (e.touches.length === 2) {
                lastTouchDist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
            }
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (e.touches.length === 1 && this.isDragging) {
                const dx = e.touches[0].clientX - this.lastMouseX;
                const dy = e.touches[0].clientY - this.lastMouseY;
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
                const zoomFactor = dist / lastTouchDist;
                const rect = this.canvas.getBoundingClientRect();
                const centerX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
                const centerY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
                this.zoomAt(zoomFactor, centerX, centerY);
                lastTouchDist = dist;
            }
        });
        
        this.canvas.addEventListener('touchend', () => {
            this.isDragging = false;
        });
    }
    
    zoomAt(factor, centerX, centerY) {
        const oldScale = this.scale;
        this.scale *= factor;
        this.scale = Math.max(0.3, Math.min(5, this.scale));
        
        // Корректируем смещение чтобы зумить в точку курсора
        this.offsetX = centerX - (centerX - this.offsetX) * (this.scale / oldScale);
        this.offsetY = centerY - (centerY - this.offsetY) * (this.scale / oldScale);
        
        this.render();
    }
    
    worldToScreen(worldX, worldY) {
        return {
            x: worldX * this.scale * CONFIG.baseScale + this.offsetX,
            y: worldY * this.scale * CONFIG.baseScale + this.offsetY
        };
    }
    
    screenToWorld(screenX, screenY) {
        return {
            x: (screenX - this.offsetX) / (this.scale * CONFIG.baseScale),
            y: (screenY - this.offsetY) / (this.scale * CONFIG.baseScale)
        };
    }
    
    handleHover(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const worldPos = this.screenToWorld(mouseX, mouseY);
        
        const tooltip = document.getElementById('tooltip');
        const obj = this.findObjectAt(worldPos.x, worldPos.y);
        
        if (obj) {
            this.hoveredObject = obj;
            tooltip.textContent = obj.label;
            tooltip.style.left = (mouseX + 15) + 'px';
            tooltip.style.top = (mouseY - 10) + 'px';
            tooltip.classList.remove('hidden');
            this.canvas.style.cursor = 'pointer';
        } else {
            this.hoveredObject = null;
            tooltip.classList.add('hidden');
            this.canvas.style.cursor = this.isDragging ? 'grabbing' : 'grab';
        }
        
        this.render();
    }
    
    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const worldPos = this.screenToWorld(mouseX, mouseY);
        
        // Сначала проверяем цветы
        const flower = this.findFlowerAt(worldPos.x, worldPos.y);
        if (flower) {
            this.selectedObject = flower;
            if (this.onObjectClick) this.onObjectClick(flower);
            this.render();
            return;
        }
        
        const obj = this.findObjectAt(worldPos.x, worldPos.y);
        if (obj) {
            this.selectedObject = obj;
            if (this.onObjectClick) this.onObjectClick(obj);
            this.render();
        } else {
            this.selectedObject = null;
            if (this.onObjectClick) this.onObjectClick(null);
            this.render();
        }
    }
    
    findFlowerAt(worldX, worldY) {
        for (const flower of this.data.flowers) {
            const dist = Math.sqrt((worldX - flower.x) ** 2 + (worldY - flower.y) ** 2);
            if (dist < flower.radius + 0.3) {
                return flower;
            }
        }
        return null;
    }
    
    findObjectAt(worldX, worldY) {
        // Проверяем объекты в обратном порядке (сверху вниз)
        for (let i = this.data.objects.length - 1; i >= 0; i--) {
            const obj = this.data.objects[i];
            
            if (obj.type === 'flowerBed') {
                if (obj.shape === 'ellipse') {
                    const dx = (worldX - obj.x) / obj.ellipseRadiusX;
                    const dy = (worldY - obj.y) / obj.ellipseRadiusY;
                    if (dx * dx + dy * dy <= 1) return obj;
                } else {
                    const dist = Math.sqrt((worldX - obj.x) ** 2 + (worldY - obj.y) ** 2);
                    if (dist <= obj.radius) return obj;
                }
            } else if (obj.type === 'tree') {
                const dist = Math.sqrt((worldX - obj.x) ** 2 + (worldY - obj.y) ** 2);
                if (dist <= obj.crownRadius) return obj;
            } else if (obj.type === 'school') {
                if (worldX >= obj.x && worldX <= obj.x + obj.width &&
                    worldY >= obj.y && worldY <= obj.y + obj.height) {
                    return obj;
                }
            } else if (obj.type === 'entrance') {
                if (worldX >= obj.x && worldX <= obj.x + obj.width &&
                    worldY >= obj.y && worldY <= obj.y + obj.height) {
                    return obj;
                }
            } else if (obj.type === 'path') {
                // Проверяем близость к сегментам пути
                for (let j = 0; j < obj.segments.length - 1; j++) {
                    const dist = this.distToSegment(worldX, worldY, obj.segments[j], obj.segments[j + 1]);
                    if (dist < obj.width / 2 + 0.5) return obj;
                }
            } else if (obj.type === 'sportsGround' || obj.type === 'bench') {
                if (worldX >= obj.x && worldX <= obj.x + obj.width &&
                    worldY >= obj.y && worldY <= obj.y + obj.height) {
                    return obj;
                }
            }
        }
        return null;
    }
    
    distToSegment(px, py, p1, p2) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const lengthSq = dx * dx + dy * dy;
        
        if (lengthSq === 0) return Math.sqrt((px - p1.x) ** 2 + (py - p1.y) ** 2);
        
        let t = ((px - p1.x) * dx + (py - p1.y) * dy) / lengthSq;
        t = Math.max(0, Math.min(1, t));
        
        const closestX = p1.x + t * dx;
        const closestY = p1.y + t * dy;
        
        return Math.sqrt((px - closestX) ** 2 + (py - closestY) ** 2);
    }
    
    render() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        
        // Очистка
        ctx.fillStyle = '#5c8a3c';
        ctx.fillRect(0, 0, w, h);
        
        ctx.save();
        
        // Рисуем участок
        const plotTL = this.worldToScreen(0, 0);
        const plotBR = this.worldToScreen(CONFIG.plotWidth, CONFIG.plotHeight);
        
        // Фон участка
        ctx.fillStyle = CONFIG.colors.grass;
        ctx.fillRect(plotTL.x, plotTL.y, plotBR.x - plotTL.x, plotBR.y - plotTL.y);
        
        // Сетка
        this.drawGrid();
        
        if (!this.data) {
            ctx.restore();
            return;
        }
        
        // Рисуем дорожки
        for (const path of this.data.paths) {
            this.drawPath(path);
        }
        
        // Рисуем клумбы
        for (const bed of this.data.flowerBeds) {
            this.drawFlowerBed(bed);
        }
        
        // Рисуем цветы
        for (const flower of this.data.flowers) {
            this.drawFlower(flower);
        }
        
        // Рисуем деревья
        for (const tree of this.data.trees) {
            this.drawTree(tree);
        }
        
        // Рисуем школу
        if (this.data.school) {
            this.drawSchool(this.data.school);
        }
        
        // Рисуем вход
        if (this.data.entrance) {
            this.drawEntrance(this.data.entrance);
        }
        
        // Рисуем дополнительные объекты
        for (const obj of this.data.objects) {
            if (obj.type === 'sportsGround') {
                this.drawSportsGround(obj);
            } else if (obj.type === 'bench') {
                this.drawBench(obj);
            }
        }
        
        // Подсветка выбран объекта
        if (this.selectedObject) {
            this.drawHighlight(this.selectedObject);
        }
        
        ctx.restore();
        
        // Размеры и масштаб
        this.drawScaleBar();
    }
    
    drawGrid() {
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        
        for (let x = 0; x <= CONFIG.plotWidth; x += 5) {
            const p1 = this.worldToScreen(x, 0);
            const p2 = this.worldToScreen(x, CONFIG.plotHeight);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
        }
        
        for (let y = 0; y <= CONFIG.plotHeight; y += 5) {
            const p1 = this.worldToScreen(0, y);
            const p2 = this.worldToScreen(CONFIG.plotWidth, y);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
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
        
        const start = this.worldToScreen(path.segments[0].x, path.segments[0].y);
        ctx.moveTo(start.x, start.y);
        
        for (let i = 1; i < path.segments.length; i++) {
            const p = this.worldToScreen(path.segments[i].x, path.segments[i].y);
            ctx.lineTo(p.x, p.y);
        }
        
        ctx.stroke();
        
        // Обводка
        ctx.strokeStyle = CONFIG.colors.pathBorder;
        ctx.lineWidth = path.width * this.scale * CONFIG.baseScale + 2;
        ctx.globalCompositeOperation = 'destination-over';
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
    }
    
    drawFlowerBed(bed) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(bed.x, bed.y);
        const isHovered = this.hoveredObject === bed;
        
        // Тень клумбы
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        if (bed.shape === 'ellipse') {
            ctx.beginPath();
            ctx.ellipse(pos.x + 3, pos.y + 3, 
                bed.ellipseRadiusX * this.scale * CONFIG.baseScale,
                bed.ellipseRadiusY * this.scale * CONFIG.baseScale,
                0, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(pos.x + 3, pos.y + 3, bed.radius * this.scale * CONFIG.baseScale, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Основа клумбы
        const gradient = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 
            (bed.shape === 'ellipse' ? Math.max(bed.ellipseRadiusX, bed.ellipseRadiusY) : bed.radius) * this.scale * CONFIG.baseScale);
        gradient.addColorStop(0, '#6B8E23');
        gradient.addColorStop(0.7, CONFIG.colors.flowerBed);
        gradient.addColorStop(1, CONFIG.colors.flowerBedBorder);
        
        ctx.fillStyle = gradient;
        ctx.strokeStyle = isHovered ? '#FFD700' : CONFIG.colors.flowerBedBorder;
        ctx.lineWidth = isHovered ? 4 : 2;
        
        if (bed.shape === 'ellipse') {
            ctx.beginPath();
            ctx.ellipse(pos.x, pos.y, 
                bed.ellipseRadiusX * this.scale * CONFIG.baseScale,
                bed.ellipseRadiusY * this.scale * CONFIG.baseScale,
                0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, bed.radius * this.scale * CONFIG.baseScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    }
    
    drawFlower(flower) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(flower.x, flower.y);
        const r = flower.radius * this.scale * CONFIG.baseScale;
        
        if (r < 0.5) return; // Слишком маленькие цветы не рисуем
        
        // Лепестки
        ctx.fillStyle = flower.color;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r * 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        // Центр цветка
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r * 0.6, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawTree(tree) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(tree.x, tree.y);
        const crownR = tree.crownRadius * this.scale * CONFIG.baseScale;
        const isHovered = this.hoveredObject === tree;
        
        // Ствол
        ctx.fillStyle = CONFIG.colors.treeTrunk;
        ctx.fillRect(pos.x - crownR * 0.15, pos.y - crownR * 0.2, crownR * 0.3, crownR * 0.8);
        
        // Крона
        const gradient = ctx.createRadialGradient(pos.x - crownR * 0.2, pos.y - crownR * 0.3, 0, pos.x, pos.y - crownR * 0.2, crownR);
        gradient.addColorStop(0, '#32CD32');
        gradient.addColorStop(0.6, tree.treeType.color);
        gradient.addColorStop(1, '#1B5E20');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y - crownR * 0.2, crownR, 0, Math.PI * 2);
        ctx.fill();
        
        // Обводка
        ctx.strokeStyle = isHovered ? '#FFD700' : '#1B5E20';
        ctx.lineWidth = isHovered ? 3 : 1;
        ctx.stroke();
    }
    
    drawSchool(school) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(school.x, school.y);
        const w = school.width * this.scale * CONFIG.baseScale;
        const h = school.height * this.scale * CONFIG.baseScale;
        const isHovered = this.hoveredObject === school;
        
        // Тень
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(pos.x + 5, pos.y + 5, w, h);
        
        // Здание
        ctx.fillStyle = CONFIG.colors.schoolBuilding;
        ctx.fillRect(pos.x, pos.y, w, h);
        
        // Крыша
        ctx.fillStyle = CONFIG.colors.schoolRoof;
        ctx.beginPath();
        ctx.moveTo(pos.x - 5, pos.y);
        ctx.lineTo(pos.x + w / 2, pos.y - 15);
        ctx.lineTo(pos.x + w + 5, pos.y);
        ctx.fill();
        
        // Окна
        ctx.fillStyle = CONFIG.colors.schoolWindow;
        const windowRows = school.floors;
        const windowCols = Math.floor(w / 25);
        const windowW = 12;
        const windowH = 15;
        const spacingX = (w - windowCols * windowW) / (windowCols + 1);
        const spacingY = (h - windowRows * windowH) / (windowRows + 1);
        
        for (let row = 0; row < windowRows; row++) {
            for (let col = 0; col < windowCols; col++) {
                const wx = pos.x + spacingX + col * (windowW + spacingX);
                const wy = pos.y + spacingY + row * (windowH + spacingY);
                ctx.fillRect(wx, wy, windowW, windowH);
            }
        }
        
        // Обводка
        ctx.strokeStyle = isHovered ? '#FFD700' : '#4E342E';
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.strokeRect(pos.x, pos.y, w, h);
        
        // Надпись
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `${Math.max(10, 12 * this.scale)}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('ШКОЛА', pos.x + w / 2, pos.y + h / 2 + 4);
    }
    
    drawEntrance(entrance) {
        const ctx = this.ctx;
        const pos = this.worldToScreen(entrance.x, entrance.y);
        const w = entrance.width * this.scale * CONFIG.baseScale;
        const h = entrance.height * this.scale * CONFIG.baseScale;
        const isHovered = this.hoveredObject === entrance;
        
        ctx.fillStyle = CONFIG.colors.entrance;
        ctx.fillRect(pos.x, pos.y, w, h);
        
        ctx.strokeStyle = isHovered ? '#FFD700' : CONFIG.colors.entranceBorder;
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.strokeRect(pos.x, pos.y, w, h);
        
        // Стрелка входа
        ctx.fillStyle = CONFIG.colors.entranceBorder;
        ctx.beginPath();
        ctx.moveTo(pos.x + w / 2 - 8, pos.y + h + 15);
        ctx.lineTo(pos.x + w / 2, pos.y + h + 5);
        ctx.lineTo(pos.x + w / 2 + 8, pos.y + h + 15);
        ctx.fill();
        
        // Надпись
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
        
        // Разметка
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(pos.x + 5, pos.y + 5, w - 10, h - 10);
        
        // Центральный круг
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
        
        if (obj.type === 'flowerBed') {
            const pos = this.worldToScreen(obj.x, obj.y);
            ctx.beginPath();
            if (obj.shape === 'ellipse') {
                ctx.ellipse(pos.x, pos.y, 
                    obj.ellipseRadiusX * this.scale * CONFIG.baseScale + 5,
                    obj.ellipseRadiusY * this.scale * CONFIG.baseScale + 5,
                    0, 0, Math.PI * 2);
            } else {
                ctx.arc(pos.x, pos.y, obj.radius * this.scale * CONFIG.baseScale + 5, 0, Math.PI * 2);
            }
            ctx.stroke();
        } else if (obj.type === 'tree') {
            const pos = this.worldToScreen(obj.x, obj.y);
            ctx.beginPath();
            ctx.arc(pos.x, pos.y - obj.crownRadius * this.scale * CONFIG.baseScale * 0.2, 
                obj.crownRadius * this.scale * CONFIG.baseScale + 5, 0, Math.PI * 2);
            ctx.stroke();
        } else if (obj.type === 'school' || obj.type === 'sportsGround' || obj.type === 'bench' || obj.type === 'entrance') {
            const pos = this.worldToScreen(obj.x, obj.y);
            ctx.strokeRect(pos.x - 5, pos.y - 5, 
                obj.width * this.scale * CONFIG.baseScale + 10,
                obj.height * this.scale * CONFIG.baseScale + 10);
        }
        
        ctx.setLineDash([]);
    }
    
    drawScaleBar() {
        const ctx = this.ctx;
        const barLengthMeters = 10;
        const barLengthPixels = barLengthMeters * this.scale * CONFIG.baseScale;
        
        const x = this.canvas.width - 120;
        const y = this.canvas.height - 30;
        
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x, y, barLengthPixels, 4);
        
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, barLengthPixels, 4);
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`${barLengthMeters}м`, x + barLengthPixels / 2, y - 8);
    }
}
