// Генератор плана школьного участка
class PlanGenerator {
    constructor() {
        this.objects = [];
        this.flowers = [];
        this.paths = [];
        this.flowerBeds = [];
        this.trees = [];
        this.school = null;
        this.entrance = null;
    }
    
    generate() {
        this.objects = [];
        this.flowers = [];
        this.paths = [];
        this.flowerBeds = [];
        this.trees = [];
        this.school = null;
        this.entrance = null;
        
        const { plotWidth, plotHeight, entranceOffsetX, entranceWidth } = CONFIG;
        
        // Генерируем вход на территорию
        this.generateEntrance(entranceOffsetX, entranceWidth);
        
        // Генерируем здание школы
        this.generateSchool();
        
        // Генерируем дорожки
        this.generatePaths();
        
        // Генерируем клумбы
        this.generateFlowerBeds();
        
        // Генерируем цветы на клумбах
        this.generateFlowersOnBeds();
        
        // Генерируем деревья
        this.generateTrees();
        
        // Генерируем дополнительные элементы
        this.generateExtras();
        
        return {
            objects: this.objects,
            flowers: this.flowers,
            paths: this.paths,
            flowerBeds: this.flowerBeds,
            trees: this.trees,
            school: this.school,
            entrance: this.entrance
        };
    }
    
    generateEntrance(offsetX, width) {
        this.entrance = {
            type: 'entrance',
            x: offsetX,
            y: 0,
            width: width,
            height: 3,
            label: 'Вход на территорию'
        };
        this.objects.push(this.entrance);
    }
    
    generateSchool() {
        const { plotWidth, plotHeight } = CONFIG;
        
        // Школа напротив входа, посередине участка
        const schoolWidth = 18 + Math.random() * 8; // 18-26м
        const schoolHeight = 10 + Math.random() * 5; // 10-15м
        
        // Позиция: напротив входа (по Y примерно на 35-45м от входа), по центру относительно входа
        const entranceCenter = this.entrance.x + this.entrance.width / 2;
        const schoolX = entranceCenter - schoolWidth / 2 + (Math.random() - 0.5) * 6;
        const schoolY = 30 + Math.random() * 10; // 30-40м от верха
        
        this.school = {
            type: 'school',
            x: schoolX,
            y: schoolY,
            width: schoolWidth,
            height: schoolHeight,
            label: 'Здание школы',
            floors: Math.random() > 0.5 ? 2 : 3
        };
        this.objects.push(this.school);
    }
    
    generatePaths() {
        const { plotWidth, plotHeight } = CONFIG;
        const entranceCenterX = this.entrance.x + this.entrance.width / 2;
        const schoolCenterX = this.school.x + this.school.width / 2;
        const schoolCenterY = this.school.y + this.school.height / 2;
        
        // Главная дорожка от входа к школе
        const mainPathWidth = 2 + Math.random();
        this.paths.push({
            type: 'path',
            label: 'Главная дорожка',
            segments: this.createCurvedPath(
                entranceCenterX, 0,
                schoolCenterX, schoolCenterY,
                4 + Math.floor(Math.random() * 3)
            ),
            width: mainPathWidth,
            category: 'main'
        });
        
        // Дорожки к краям участка
        const sidePathsCount = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < sidePathsCount; i++) {
            const startX = Math.random() * plotWidth;
            const startY = Math.random() * plotHeight;
            const endX = Math.random() * plotWidth;
            const endY = Math.random() * plotHeight;
            
            this.paths.push({
                type: 'path',
                label: `Дорожка ${i + 1}`,
                segments: this.createCurvedPath(startX, startY, endX, endY, 3 + Math.floor(Math.random() * 2)),
                width: 1.2 + Math.random() * 0.8,
                category: 'secondary'
            });
        }
        
        // Кольцевая дорожка вокруг клумб
        if (this.flowerBeds.length > 0) {
            this.paths.push({
                type: 'path',
                label: 'Прогулочная дорожка',
                segments: this.createLoopPath(this.flowerBeds),
                width: 1.5,
                category: 'loop'
            });
        }
        
        this.objects.push(...this.paths);
    }
    
    createCurvedPath(x1, y1, x2, y2, segments) {
        const points = [];
        points.push({ x: x1, y: y1 });
        
        for (let i = 1; i < segments; i++) {
            const t = i / segments;
            const midX = (x1 + x2) / 2 + (Math.random() - 0.5) * 20;
            const midY = (y1 + y2) / 2 + (Math.random() - 0.5) * 15;
            
            points.push({
                x: (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2,
                y: (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * midY + t * t * y2
            });
        }
        
        points.push({ x: x2, y: y2 });
        return points;
    }
    
    createLoopPath(flowerBeds) {
        if (flowerBeds.length === 0) return [];
        
        // Создаём кольцевую дорожку вокруг клумб
        const centerX = flowerBeds.reduce((sum, bed) => sum + bed.x, 0) / flowerBeds.length;
        const centerY = flowerBeds.reduce((sum, bed) => sum + bed.y, 0) / flowerBeds.length;
        const radius = Math.max(...flowerBeds.map(bed => 
            Math.sqrt((bed.x - centerX) ** 2 + (bed.y - centerY) ** 2) + bed.radius
        )) + 2;
        
        const segments = 12;
        const points = [];
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            points.push({
                x: centerX + Math.cos(angle) * radius,
                y: centerY + Math.sin(angle) * radius
            });
        }
        return points;
    }
    
    generateFlowerBeds() {
        const { plotWidth, plotHeight } = CONFIG;
        const bedCount = 3 + Math.floor(Math.random() * 4); // 3-6 клумб
        
        for (let i = 0; i < bedCount; i++) {
            let attempts = 0;
            let placed = false;
            
            while (attempts < 50 && !placed) {
                const radius = 2 + Math.random() * 4; // 2-6м
                const margin = 5;
                const x = margin + Math.random() * (plotWidth - 2 * margin);
                const y = margin + Math.random() * (plotHeight - 2 * margin);
                
                // Проверяем, не пересекается ли с другими объектами
                if (this.checkFreeSpace(x, y, radius * 2)) {
                    const flowerType = CONFIG.flowerTypes[Math.floor(Math.random() * CONFIG.flowerTypes.length)];
                    
                    const bed = {
                        type: 'flowerBed',
                        x: x,
                        y: y,
                        radius: radius,
                        label: `Клумба "${flowerType.name}"`,
                        flowerType: flowerType,
                        shape: Math.random() > 0.3 ? 'circle' : 'ellipse',
                        ellipseRadiusX: Math.random() > 0.5 ? radius * 1.3 : radius,
                        ellipseRadiusY: Math.random() > 0.5 ? radius * 0.8 : radius,
                    };
                    
                    this.flowerBeds.push(bed);
                    this.objects.push(bed);
                    placed = true;
                }
                attempts++;
            }
        }
    }
    
    generateFlowersOnBeds() {
        for (const bed of this.flowerBeds) {
            const flowerCount = Math.floor((bed.radius * bed.radius * Math.PI) / (bed.flowerType.spacing * bed.flowerType.spacing));
            
            // Используем спиральное расположение для реалистичности (как подсолнух)
            const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // ~137.5°
            
            for (let i = 0; i < flowerCount; i++) {
                const r = Math.sqrt(i / flowerCount) * (bed.radius - 0.3);
                const theta = i * goldenAngle;
                
                const fx = bed.x + r * Math.cos(theta);
                const fy = bed.y + r * Math.sin(theta);
                
                // Проверяем, что цветок внутри клумбы
                if (bed.shape === 'circle') {
                    if ((fx - bed.x) ** 2 + (fy - bed.y) ** 2 > (bed.radius - 0.3) ** 2) continue;
                } else {
                    if ((fx - bed.x) ** 2 / bed.ellipseRadiusX ** 2 + (fy - bed.y) ** 2 / bed.ellipseRadiusY ** 2 > 1) continue;
                }
                
                const colorIndex = Math.floor(Math.random() * bed.flowerType.colors.length);
                
                this.flowers.push({
                    type: 'flower',
                    x: fx,
                    y: fy,
                    radius: 0.2 + Math.random() * 0.15,
                    color: bed.flowerType.colors[colorIndex],
                    flowerType: bed.flowerType,
                    parentBed: bed,
                    label: bed.flowerType.name
                });
            }
        }
    }
    
    generateTrees() {
        const { plotWidth, plotHeight } = CONFIG;
        const treeCount = 5 + Math.floor(Math.random() * 6); // 5-10 деревьев
        
        for (let i = 0; i < treeCount; i++) {
            let attempts = 0;
            let placed = false;
            
            while (attempts < 50 && !placed) {
                const treeType = CONFIG.treeTypes[Math.floor(Math.random() * CONFIG.treeTypes.length)];
                const margin = 6;
                const x = margin + Math.random() * (plotWidth - 2 * margin);
                const y = margin + Math.random() * (plotHeight - 2 * margin);
                const crownRadius = treeType.crownRadius * (0.8 + Math.random() * 0.4);
                
                if (this.checkFreeSpace(x, y, crownRadius * 2)) {
                    const tree = {
                        type: 'tree',
                        x: x,
                        y: y,
                        crownRadius: crownRadius,
                        trunkHeight: treeType.trunkHeight,
                        label: treeType.name,
                        treeType: treeType,
                        age: 5 + Math.floor(Math.random() * 20)
                    };
                    
                    this.trees.push(tree);
                    this.objects.push(tree);
                    placed = true;
                }
                attempts++;
            }
        }
    }
    
    generateExtras() {
        const { plotWidth, plotHeight } = CONFIG;
        
        // Спортивная площадка
        if (Math.random() > 0.3) {
            const sw = 15 + Math.random() * 10;
            const sh = 10 + Math.random() * 5;
            const sx = 5 + Math.random() * (plotWidth - sw - 10);
            const sy = 5 + Math.random() * (plotHeight - sh - 10);
            
            if (this.checkFreeSpace(sx + sw/2, sy + sh/2, Math.max(sw, sh))) {
                this.objects.push({
                    type: 'sportsGround',
                    x: sx,
                    y: sy,
                    width: sw,
                    height: sh,
                    label: 'Спортивная площадка'
                });
            }
        }
        
        // Скамейки
        const benchCount = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < benchCount; i++) {
            const bx = 10 + Math.random() * (plotWidth - 20);
            const by = 10 + Math.random() * (plotHeight - 20);
            
            if (this.checkFreeSpace(bx, by, 2)) {
                this.objects.push({
                    type: 'bench',
                    x: bx,
                    y: by,
                    width: 2,
                    height: 0.6,
                    label: 'Скамейка'
                });
            }
        }
    }
    
    checkFreeSpace(x, y, minDist) {
        // Проверяем расстояние до школы
        if (this.school) {
            const schoolCX = this.school.x + this.school.width / 2;
            const schoolCY = this.school.y + this.school.height / 2;
            const dist = Math.sqrt((x - schoolCX) ** 2 + (y - schoolCY) ** 2);
            if (dist < Math.max(this.school.width, this.school.height) / 2 + minDist / 2) return false;
        }
        
        // Проверяем другие клумбы
        for (const bed of this.flowerBeds) {
            const dist = Math.sqrt((x - bed.x) ** 2 + (y - bed.y) ** 2);
            if (dist < (bed.radius + minDist / 2)) return false;
        }
        
        // Проверяем деревья
        for (const tree of this.trees) {
            const dist = Math.sqrt((x - tree.x) ** 2 + (y - tree.y) ** 2);
            if (dist < (tree.crownRadius + minDist / 2)) return false;
        }
        
        return true;
    }
}
