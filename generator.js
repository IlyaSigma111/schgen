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
        this.mainPath = null;
    }

    generate() {
        this.objects = [];
        this.flowers = [];
        this.paths = [];
        this.flowerBeds = [];
        this.trees = [];
        this.school = null;
        this.entrance = null;
        this.mainPath = null;

        const { plotWidth, plotHeight, entranceOffsetX, entranceWidth } = CONFIG;

        // 1. Сначала генерируем вход
        this.generateEntrance(entranceOffsetX, entranceWidth);

        // 2. Генерируем здание школы
        this.generateSchool();

        // 3. Генерируем главную дорожку ОТ ВХОДА до ВХОДА В ШКОЛУ
        this.generateMainPath();

        // 4. Генерируем дополнительные дорожки
        this.generateExtraPaths();

        // 5. Генерируем клумбы (исключая территорию школы и дорожки)
        this.generateFlowerBeds();

        // 6. Генерируем цветы на клумбах
        this.generateFlowersOnBeds();

        // 7. Генерируем деревья (исключая занятые зоны)
        this.generateTrees();

        // 8. Доп. элементы
        this.generateExtras();

        // Собираем все объекты
        this.objects.push(this.entrance, this.school, this.mainPath, ...this.paths, ...this.flowerBeds, ...this.trees);

        return {
            objects: this.objects,
            flowers: this.flowers,
            paths: [...this.paths, this.mainPath],
            flowerBeds: this.flowerBeds,
            trees: this.trees,
            school: this.school,
            entrance: this.entrance,
            mainPath: this.mainPath
        };
    }

    generateEntrance(offsetX, width) {
        this.entrance = {
            type: 'entrance',
            x: offsetX,
            y: 0,
            width: width,
            height: 4,
            label: 'Вход на территорию',
            clickable: true
        };
    }

    generateSchool() {
        const { plotWidth, plotHeight } = CONFIG;
        const entranceCenterX = this.entrance.x + this.entrance.width / 2;

        // Школа — напротив входа, на reasonable distance
        const schoolWidth = 20 + Math.random() * 6;
        const schoolHeight = 12 + Math.random() * 4;

        // Позиция: по X центрируем относительно входа, по Y — в глубине участка
        const schoolX = entranceCenterX - schoolWidth / 2;
        const schoolY = 28 + Math.random() * 8; // 28-36м от верха

        this.school = {
            type: 'school',
            x: schoolX,
            y: schoolY,
            width: schoolWidth,
            height: schoolHeight,
            label: 'Здание школы',
            floors: Math.random() > 0.5 ? 2 : 3,
            clickable: true
        };
    }

    generateMainPath() {
        const entranceCenterX = this.entrance.x + this.entrance.width / 2;
        const entranceY = this.entrance.y + this.entrance.height;
        const schoolCenterX = this.school.x + this.school.width / 2;
        const schoolEntranceY = this.school.y; // вход в школу на передней стороне

        // Прямая дорожка + немного изгиба
        const midY = entranceY + (schoolEntranceY - entranceY) * 0.5;
        const offset = (Math.random() - 0.5) * 8;

        this.mainPath = {
            type: 'path',
            label: 'Главная дорожка (вход → школа)',
            segments: [
                { x: entranceCenterX, y: entranceY },
                { x: entranceCenterX + offset, y: midY },
                { x: schoolCenterX, y: schoolEntranceY }
            ],
            width: 2.5,
            category: 'main',
            clickable: true
        };

        this.paths.push(this.mainPath);
    }

    generateExtraPaths() {
        const { plotWidth, plotHeight } = CONFIG;

        // Боковые дорожки от главной к краям
        const mainPath = this.mainPath;
        const numBranches = 2 + Math.floor(Math.random() * 2);

        for (let i = 0; i < numBranches; i++) {
            // Берём точку на главной дорожке
            const segIdx = Math.floor(Math.random() * (mainPath.segments.length - 1));
            const t = Math.random();
            const branchStart = {
                x: mainPath.segments[segIdx].x + (mainPath.segments[segIdx + 1].x - mainPath.segments[segIdx].x) * t,
                y: mainPath.segments[segIdx].y + (mainPath.segments[segIdx + 1].y - mainPath.segments[segIdx].y) * t
            };

            const side = Math.random() > 0.5 ? 1 : -1;
            const branchEnd = {
                x: Math.max(5, Math.min(plotWidth - 5, branchStart.x + side * (10 + Math.random() * 20))),
                y: Math.max(5, Math.min(plotHeight - 5, branchStart.y + (Math.random() - 0.3) * 20))
            };

            const midX = (branchStart.x + branchEnd.x) / 2 + (Math.random() - 0.5) * 10;

            this.paths.push({
                type: 'path',
                label: `Дорожка ${i + 1}`,
                segments: [branchStart, { x: midX, y: (branchStart.y + branchEnd.y) / 2 }, branchEnd],
                width: 1.5,
                category: 'secondary',
                clickable: true
            });
        }
    }

    generateFlowerBeds() {
        const { plotWidth, plotHeight } = CONFIG;
        const bedCount = 4 + Math.floor(Math.random() * 3); // 4-6 клумб

        // Зоны-исключения: школа + главная дорожка
        const exclusionZones = this.getExclusionZones();

        for (let i = 0; i < bedCount; i++) {
            let attempts = 0;
            let placed = false;

            while (attempts < 100 && !placed) {
                const radius = 2 + Math.random() * 3.5;
                const margin = 4;
                const x = margin + Math.random() * (plotWidth - 2 * margin);
                const y = margin + Math.random() * (plotHeight - 2 * margin);

                if (this.isFree(x, y, radius + 1, exclusionZones)) {
                    const flowerType = CONFIG.flowerTypes[Math.floor(Math.random() * CONFIG.flowerTypes.length)];
                    const isEllipse = Math.random() > 0.4;

                    const bed = {
                        type: 'flowerBed',
                        x: x,
                        y: y,
                        radius: radius,
                        label: `Клумба "${flowerType.name}"`,
                        flowerType: flowerType,
                        shape: isEllipse ? 'ellipse' : 'circle',
                        ellipseRadiusX: isEllipse ? radius * (1.1 + Math.random() * 0.4) : radius,
                        ellipseRadiusY: isEllipse ? radius * (0.7 + Math.random() * 0.2) : radius,
                        clickable: true
                    };

                    this.flowerBeds.push(bed);
                    exclusionZones.push({
                        type: 'circle',
                        cx: x, cy: y,
                        r: radius + 1
                    });
                    placed = true;
                }
                attempts++;
            }
        }
    }

    generateFlowersOnBeds() {
        for (const bed of this.flowerBeds) {
            const avgR = bed.shape === 'ellipse'
                ? (bed.ellipseRadiusX + bed.ellipseRadiusY) / 2
                : bed.radius;
            const area = bed.shape === 'ellipse'
                ? Math.PI * bed.ellipseRadiusX * bed.ellipseRadiusY
                : Math.PI * bed.radius * bed.radius;
            const flowerCount = Math.max(8, Math.floor(area / (bed.flowerType.spacing * bed.flowerType.spacing * 0.8)));

            // Спиральное расположение (Фибоначчи)
            const goldenAngle = Math.PI * (3 - Math.sqrt(5));

            for (let i = 0; i < flowerCount; i++) {
                const r = Math.sqrt((i + 0.5) / flowerCount) * (avgR - 0.4);
                const theta = i * goldenAngle;

                const fx = bed.x + r * Math.cos(theta);
                const fy = bed.y + r * Math.sin(theta);

                // Проверяем, что внутри клумбы
                let inside = false;
                if (bed.shape === 'circle') {
                    inside = ((fx - bed.x) ** 2 + (fy - bed.y) ** 2) <= (bed.radius - 0.35) ** 2;
                } else {
                    inside = ((fx - bed.x) ** 2 / bed.ellipseRadiusX ** 2 + (fy - bed.y) ** 2 / bed.ellipseRadiusY ** 2) <= 1;
                }
                if (!inside) continue;

                const colorIdx = Math.floor(Math.random() * bed.flowerType.colors.length);
                this.flowers.push({
                    type: 'flower',
                    x: fx,
                    y: fy,
                    radius: 0.25 + Math.random() * 0.15,
                    color: bed.flowerType.colors[colorIdx],
                    flowerType: bed.flowerType,
                    parentBed: bed,
                    label: bed.flowerType.name,
                    clickable: true
                });
            }
        }
    }

    generateTrees() {
        const { plotWidth, plotHeight } = CONFIG;
        const treeCount = 6 + Math.floor(Math.random() * 5);
        const exclusionZones = this.getExclusionZones();

        for (const bed of this.flowerBeds) {
            exclusionZones.push({
                type: bed.shape === 'ellipse' ? 'ellipse' : 'circle',
                cx: bed.x, cy: bed.y,
                r: bed.shape === 'ellipse' ? Math.max(bed.ellipseRadiusX, bed.ellipseRadiusY) + 2 : bed.radius + 2
            });
        }

        for (let i = 0; i < treeCount; i++) {
            let attempts = 0;
            let placed = false;

            while (attempts < 100 && !placed) {
                const treeType = CONFIG.treeTypes[Math.floor(Math.random() * CONFIG.treeTypes.length)];
                const margin = 5;
                const x = margin + Math.random() * (plotWidth - 2 * margin);
                const y = margin + Math.random() * (plotHeight - 2 * margin);
                const crownRadius = treeType.crownRadius * (0.8 + Math.random() * 0.4);

                if (this.isFree(x, y, crownRadius + 1.5, exclusionZones)) {
                    this.trees.push({
                        type: 'tree',
                        x: x,
                        y: y,
                        crownRadius: crownRadius,
                        trunkHeight: treeType.trunkHeight,
                        label: treeType.name,
                        treeType: treeType,
                        age: 5 + Math.floor(Math.random() * 20),
                        clickable: true
                    });
                    placed = true;
                }
                attempts++;
            }
        }
    }

    generateExtras() {
        const { plotWidth, plotHeight } = CONFIG;
        const exclusionZones = this.getExclusionZones();

        for (const bed of this.flowerBeds) {
            exclusionZones.push({
                type: 'circle',
                cx: bed.x, cy: bed.y,
                r: bed.shape === 'ellipse' ? Math.max(bed.ellipseRadiusX, bed.ellipseRadiusY) + 1.5 : bed.radius + 1.5
            });
        }
        for (const tree of this.trees) {
            exclusionZones.push({ type: 'circle', cx: tree.x, cy: tree.y, r: tree.crownRadius + 1 });
        }

        // Спортивная площадка
        if (Math.random() > 0.3) {
            const sw = 12 + Math.random() * 8;
            const sh = 8 + Math.random() * 5;
            let attempts = 0;
            while (attempts < 50) {
                const sx = 5 + Math.random() * (plotWidth - sw - 10);
                const sy = 5 + Math.random() * (plotHeight - sh - 10);
                if (this.isFree(sx + sw / 2, sy + sh / 2, Math.max(sw, sh) / 2 + 1, exclusionZones)) {
                    this.objects.push({
                        type: 'sportsGround',
                        x: sx, y: sy,
                        width: sw, height: sh,
                        label: 'Спортивная площадка',
                        clickable: true
                    });
                    break;
                }
                attempts++;
            }
        }

        // Скамейки
        for (let i = 0; i < 3; i++) {
            let attempts = 0;
            while (attempts < 50) {
                const bx = 8 + Math.random() * (plotWidth - 16);
                const by = 8 + Math.random() * (plotHeight - 16);
                if (this.isFree(bx, by, 2, exclusionZones)) {
                    this.objects.push({
                        type: 'bench',
                        x: bx, y: by,
                        width: 2, height: 0.6,
                        label: 'Скамейка',
                        clickable: true
                    });
                    break;
                }
                attempts++;
            }
        }
    }

    getExclusionZones() {
        const zones = [];
        // Школа с отступом
        if (this.school) {
            const scx = this.school.x + this.school.width / 2;
            const scy = this.school.y + this.school.height / 2;
            zones.push({
                type: 'rect',
                cx: scx, cy: scy,
                w: this.school.width + 6,
                h: this.school.height + 6
            });
        }
        // Главная дорожка
        if (this.mainPath) {
            for (const seg of this.mainPath.segments) {
                zones.push({ type: 'circle', cx: seg.x, cy: seg.y, r: this.mainPath.width + 1 });
            }
        }
        return zones;
    }

    isFree(x, y, radius, exclusionZones) {
        for (const zone of exclusionZones) {
            if (zone.type === 'circle') {
                const dist = Math.sqrt((x - zone.cx) ** 2 + (y - zone.cy) ** 2);
                if (dist < radius + zone.r) return false;
            } else if (zone.type === 'rect') {
                const halfW = zone.w / 2;
                const halfH = zone.h / 2;
                if (Math.abs(x - zone.cx) < halfW + radius && Math.abs(y - zone.cy) < halfH + radius) return false;
            } else if (zone.type === 'ellipse') {
                const dx = (x - zone.cx) / zone.r;
                const dy = (y - zone.cy) / zone.r;
                if (dx * dx + dy * dy < 1.5) return false;
            }
        }
        return true;
    }
}
