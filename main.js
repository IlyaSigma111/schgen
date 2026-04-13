// Главный файл приложения
let generator;
let renderer;
let currentData = null;

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('mainCanvas');
    renderer = new PlanRenderer(canvas);
    generator = new PlanGenerator();
    
    // Привязываем обработчик клика
    renderer.onObjectClick = handleObjectClick;
    
    // Кнопка генерации
    document.getElementById('generateBtn').addEventListener('click', () => {
        generateNewPlan();
    });
    
    // Кнопка сброса вида
    document.getElementById('resetViewBtn').addEventListener('click', () => {
        renderer.scale = 1;
        renderer.offsetX = 0;
        renderer.offsetY = 0;
        renderer.render();
    });
    
    // Первая генерация
    generateNewPlan();
});

function generateNewPlan() {
    currentData = generator.generate();
    renderer.data = currentData;
    
    // Центрируем вид на участке
    const container = renderer.canvas.parentElement;
    const plotW = CONFIG.plotWidth * CONFIG.baseScale;
    const plotH = CONFIG.plotHeight * CONFIG.baseScale;
    
    renderer.scale = Math.min(container.clientWidth / plotW, container.clientHeight / plotH) * 0.9;
    renderer.offsetX = (container.clientWidth - plotW * renderer.scale) / 2;
    renderer.offsetY = (container.clientHeight - plotH * renderer.scale) / 2;
    
    renderer.selectedObject = null;
    document.getElementById('infoContent').innerHTML = 
        '<p class="placeholder">Нажми на объект на плане, чтобы увидеть расчёты и полезные факты</p>';
    
    renderer.render();
}

function handleObjectClick(obj) {
    const infoContent = document.getElementById('infoContent');
    
    if (!obj) {
        infoContent.innerHTML = '<p class="placeholder">Нажми на объект на плане, чтобы увидеть расчёты и полезные факты</p>';
        return;
    }
    
    let html = '';
    
    switch (obj.type) {
        case 'flower':
            html = generateFlowerInfo(obj);
            break;
        case 'flowerBed':
            html = generateFlowerBedInfo(obj);
            break;
        case 'tree':
            html = generateTreeInfo(obj);
            break;
        case 'school':
            html = generateSchoolInfo(obj);
            break;
        case 'path':
            html = generatePathInfo(obj);
            break;
        case 'entrance':
            html = generateEntranceInfo(obj);
            break;
        case 'sportsGround':
            html = generateSportsGroundInfo(obj);
            break;
        case 'bench':
            html = generateBenchInfo(obj);
            break;
        default:
            html = '<p>Неизвестный объект</p>';
    }
    
    infoContent.innerHTML = html;
}

function generateFlowerInfo(flower) {
    const ft = flower.flowerType;
    const bed = flower.parentBed;
    const pi = Math.PI.toFixed(4);
    
    return `
        <div class="info-section">
            <h3>🌸 ${ft.name}</h3>
            <p><strong>Цвет:</strong> <span style="display:inline-block;width:20px;height:20px;background:${flower.color};border-radius:50%;vertical-align:middle;"></span></p>
            <p><strong>Координаты:</strong> (${flower.x.toFixed(1)}м; ${flower.y.toFixed(1)}м)</p>
        </div>
        
        <div class="info-section">
            <h3>📐 Расчёты для клумбы</h3>
            <div class="formula">
                <strong>Площадь клумбы (круг):</strong><br>
                S = π × r²<br>
                S = ${pi} × ${bed.radius.toFixed(1)}²<br>
                S ≈ ${(Math.PI * bed.radius * bed.radius).toFixed(1)} м²
            </div>
            <div class="formula">
                <strong>Длина окружности клумбы:</strong><br>
                C = 2 × π × r<br>
                C = 2 × ${pi} × ${bed.radius.toFixed(1)}<br>
                C ≈ ${(2 * Math.PI * bed.radius).toFixed(1)} м
            </div>
            <p class="result">Количество цветов на клумбе: ~${Math.floor((bed.radius * bed.radius * Math.PI) / (ft.spacing * ft.spacing))} шт.</p>
        </div>
        
        <div class="info-section">
            <h3>📝 Полезные факты</h3>
            <div class="fact">${ft.fact}</div>
            <div class="fact">💧 При посадке цветов располагайте их на расстоянии ${ft.spacing}м друг от друга — так у них будет достаточно места для роста.</div>
            <div class="fact">🌱 ${ft.plantingTip}</div>
        </div>
    `;
}

function generateFlowerBedInfo(bed) {
    const ft = bed.flowerType;
    const pi = Math.PI.toFixed(4);
    const area = bed.shape === 'ellipse' 
        ? Math.PI * bed.ellipseRadiusX * bed.ellipseRadiusY 
        : Math.PI * bed.radius * bed.radius;
    const circumference = bed.shape === 'ellipse' 
        ? Math.PI * (3 * (bed.ellipseRadiusX + bed.ellipseRadiusY) - Math.sqrt((3 * bed.ellipseRadiusX + bed.ellipseRadiusY) * (bed.ellipseRadiusX + 3 * bed.ellipseRadiusY)))
        : 2 * Math.PI * bed.radius;
    
    return `
        <div class="info-section">
            <h3>🌺 ${bed.label}</h3>
            <p><strong>Форма:</strong> ${bed.shape === 'circle' ? 'Круг' : 'Эллипс'}</p>
            <p><strong>Координаты центра:</strong> (${bed.x.toFixed(1)}м; ${bed.y.toFixed(1)}м)</p>
        </div>
        
        <div class="info-section">
            <h3>📐 Геометрические расчёты</h3>
            ${bed.shape === 'circle' ? `
                <div class="formula">
                    <strong>Радиус:</strong> r = ${bed.radius.toFixed(1)} м<br>
                    <strong>Диаметр:</strong> d = 2r = ${(2 * bed.radius).toFixed(1)} м
                </div>
                <div class="formula">
                    <strong>Площадь круга:</strong><br>
                    S = π × r²<br>
                    S = ${pi} × ${bed.radius.toFixed(1)}²<br>
                    S = ${pi} × ${(bed.radius * bed.radius).toFixed(2)}<br>
                    <span class="result">S ≈ ${(Math.PI * bed.radius * bed.radius).toFixed(1)} м²</span>
                </div>
                <div class="formula">
                    <strong>Длина окружности:</strong><br>
                    C = 2 × π × r<br>
                    C = 2 × ${pi} × ${bed.radius.toFixed(1)}<br>
                    <span class="result">C ≈ ${(2 * Math.PI * bed.radius).toFixed(1)} м</span>
                </div>
            ` : `
                <div class="formula">
                    <strong>Полуоси эллипса:</strong><br>
                    a = ${bed.ellipseRadiusX.toFixed(1)} м<br>
                    b = ${bed.ellipseRadiusY.toFixed(1)} м
                </div>
                <div class="formula">
                    <strong>Площадь эллипса:</strong><br>
                    S = π × a × b<br>
                    S = ${pi} × ${bed.ellipseRadiusX.toFixed(1)} × ${bed.ellipseRadiusY.toFixed(1)}<br>
                    <span class="result">S ≈ ${area.toFixed(1)} м²</span>
                </div>
                <div class="formula">
                    <strong>Приближённая длина окружности эллипса:</strong><br>
                    C ≈ π × (3(a+b) - √((3a+b)(a+3b)))<br>
                    <span class="result">C ≈ ${circumference.toFixed(1)} м</span>
                </div>
            `}
        </div>
        
        <div class="info-section">
            <h3>🌸 Цветы: ${ft.name}</h3>
            <p><strong>Расстояние между растениями:</strong> ${ft.spacing} м</p>
            <p class="result">Примерное количество цветов: ~${Math.floor(area / (ft.spacing * ft.spacing))} шт.</p>
            <div class="fact">${ft.fact}</div>
            <div class="fact">💧 ${ft.plantingTip}</div>
        </div>
        
        <div class="info-section">
            <h3>📚 Советы по посадке</h3>
            <div class="fact">Для круглой клумбы начинайте сажать цветы от центра по спирали — так они будут расположены равномерно.</div>
            <div class="fact">Оптимальная плотность посадки: 4-9 растений на 1 м² в зависимости от размера растения.</div>
            <div class="fact">Клумбу лучше располагать на солнечном месте — минимум 6 часов солнца в день.</div>
        </div>
    `;
}

function generateTreeInfo(tree) {
    const age = tree.age;
    const crownArea = Math.PI * tree.crownRadius * tree.crownRadius;
    const pi = Math.PI.toFixed(4);
    
    return `
        <div class="info-section">
            <h3>🌳 ${tree.treeType.name}</h3>
            <p><strong>Возраст:</strong> ~${age} лет</p>
            <p><strong>Координаты:</strong> (${tree.x.toFixed(1)}м; ${tree.y.toFixed(1)}м)</p>
        </div>
        
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                <strong>Радиус кроны:</strong> r = ${tree.crownRadius.toFixed(1)} м<br>
                <strong>Площадь кроны:</strong><br>
                S = π × r² = ${pi} × ${tree.crownRadius.toFixed(1)}²<br>
                <span class="result">S ≈ ${crownArea.toFixed(1)} м²</span>
            </div>
            <div class="formula">
                <strong>Высота ствола:</strong> ~${tree.trunkHeight} м
            </div>
        </div>
        
        <div class="info-section">
            <h3>📝 Полезные факты</h3>
            <div class="fact">Одно взрослое дерево выделяет достаточно кислорода для 3 человек в день.</div>
            <div class="fact">Деревья высаживают на расстоянии не менее 5 метров от зданий.</div>
            <div class="fact">Деревья снижают температуру вокруг на 2-8°C в жаркий день.</div>
            <div class="fact">💧 При посадке дерева: яма должна быть в 2-3 раза шире корневого кома.</div>
        </div>
    `;
}

function generateSchoolInfo(school) {
    const area = school.width * school.height;
    const perimeter = 2 * (school.width + school.height);
    const pi = Math.PI.toFixed(4);
    
    return `
        <div class="info-section">
            <h3>🏫 Здание школы</h3>
            <p><strong>Этажность:</strong> ${school.floors} этажа</p>
            <p><strong>Координаты:</strong> (${school.x.toFixed(1)}м; ${school.y.toFixed(1)}м)</p>
        </div>
        
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                <strong>Размеры здания:</strong><br>
                Длина: ${school.width.toFixed(1)} м<br>
                Ширина: ${school.height.toFixed(1)} м
            </div>
            <div class="formula">
                <strong>Площадь основания:</strong><br>
                S = a × b<br>
                S = ${school.width.toFixed(1)} × ${school.height.toFixed(1)}<br>
                <span class="result">S ≈ ${area.toFixed(1)} м²</span>
            </div>
            <div class="formula">
                <strong>Периметр здания:</strong><br>
                P = 2 × (a + b)<br>
                P = 2 × (${school.width.toFixed(1)} + ${school.height.toFixed(1)})<br>
                <span class="result">P ≈ ${perimeter.toFixed(1)} м</span>
            </div>
            ${school.floors > 1 ? `
            <div class="formula">
                <strong>Общая площадь (все этажи):</strong><br>
                S общ = ${area.toFixed(1)} × ${school.floors} ≈ ${(area * school.floors).toFixed(1)} м²
            </div>
            ` : ''}
        </div>
        
        <div class="info-section">
            <h3>📚 Полезные факты</h3>
            <div class="fact">Стандартная площадь школьного класса — 50-60 м² при норме 2.5 м² на ученика.</div>
            <div class="fact">Окна classrooms должны выходить на восток или юг для лучшего освещения.</div>
            <div class="fact">Высота потолков в школе по нормам — не менее 3 метров.</div>
        </div>
    `;
}

function generatePathInfo(path) {
    // Считаем длину пути
    let totalLength = 0;
    for (let i = 0; i < path.segments.length - 1; i++) {
        const dx = path.segments[i + 1].x - path.segments[i].x;
        const dy = path.segments[i + 1].y - path.segments[i].y;
        totalLength += Math.sqrt(dx * dx + dy * dy);
    }
    const area = totalLength * path.width;
    
    return `
        <div class="info-section">
            <h3>🛤️ ${path.label}</h3>
            <p><strong>Категория:</strong> ${path.category === 'main' ? 'Главная' : path.category === 'loop' ? 'Прогулочная' : 'Второстепенная'}</p>
            <p><strong>Ширина:</strong> ${path.width.toFixed(1)} м</p>
            <p><strong>Количество точек:</strong> ${path.segments.length}</p>
        </div>
        
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                <strong>Длина дорожки (сумма отрезков):</strong><br>
                L = Σ √(Δx² + Δy²)<br>
                <span class="result">L ≈ ${totalLength.toFixed(1)} м</span>
            </div>
            <div class="formula">
                <strong>Площадь покрытия:</strong><br>
                S = L × w<br>
                S = ${totalLength.toFixed(1)} × ${path.width.toFixed(1)}<br>
                <span class="result">S ≈ ${area.toFixed(1)} м²</span>
            </div>
        </div>
        
        <div class="info-section">
            <h3>📚 Полезные факты</h3>
            <div class="fact">Оптимальная ширина школьных дорожек — 1.5-2 метра для комфортного прохода.</div>
            <div class="fact">Для покрытия дорожек используют асфальт, тротуарную плитку или гравий.</div>
            <div class="fact">Уклон дорожек должен быть не более 5% для стока воды.</div>
        </div>
    `;
}

function generateEntranceInfo(entrance) {
    const area = entrance.width * entrance.height;
    
    return `
        <div class="info-section">
            <h3>🚪 Вход на территорию</h3>
            <p><strong>Ширина:</strong> ${entrance.width} м</p>
            <p><strong>Расположение:</strong> ${entrance.x}м от левого края (верхняя сторона)</p>
        </div>
        
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                <strong>Площадь входной зоны:</strong><br>
                S = a × b = ${entrance.width} × ${entrance.height}<br>
                <span class="result">S = ${area} м²</span>
            </div>
        </div>
        
        <div class="info-section">
            <h3>📚 Полезные факты</h3>
            <div class="fact">Вход на школьную территорию должен быть обозначен и хорошо освещён.</div>
            <div class="fact">Стандартная ширина ворот для школьного участка — не менее 3-4 метров.</div>
        </div>
    `;
}

function generateSportsGroundInfo(obj) {
    const area = obj.width * obj.height;
    const perimeter = 2 * (obj.width + obj.height);
    
    return `
        <div class="info-section">
            <h3>⚽ Спортивная площадка</h3>
            <p><strong>Размеры:</strong> ${obj.width.toFixed(1)}м × ${obj.height.toFixed(1)}м</p>
        </div>
        
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                <strong>Площадь площадки:</strong><br>
                S = a × b = ${obj.width.toFixed(1)} × ${obj.height.toFixed(1)}<br>
                <span class="result">S ≈ ${area.toFixed(1)} м²</span>
            </div>
            <div class="formula">
                <strong>Периметр:</strong><br>
                P = 2 × (a + b) = 2 × (${obj.width.toFixed(1)} + ${obj.height.toFixed(1)})<br>
                <span class="result">P ≈ ${perimeter.toFixed(1)} м</span>
            </div>
        </div>
        
        <div class="info-section">
            <h3>📚 Полезные факты</h3>
            <div class="fact">Минимальный размер баскетбольной площадки — 28 × 15 метров.</div>
            <div class="fact">Для школьного участка рекомендуется иметь как минимум одну спортивную площадку.</div>
        </div>
    `;
}

function generateBenchInfo(obj) {
    return `
        <div class="info-section">
            <h3>🪑 Скамейка</h3>
            <p><strong>Размеры:</strong> ${obj.width}м × ${obj.height}м</p>
            <p><strong>Расположение:</strong> (${obj.x.toFixed(1)}м; ${obj.y.toFixed(1)}м)</p>
        </div>
        
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                <strong>Площадь:</strong><br>
                S = ${obj.width} × ${obj.height} = ${(obj.width * obj.height).toFixed(2)} м²
            </div>
        </div>
        
        <div class="info-section">
            <h3>📚 Полезные факты</h3>
            <div class="fact">Стандартная длина школьной скамейки — 1.5-2 метра.</div>
            <div class="fact">Скамейки рекомендуется располагать в тенистых местах участка.</div>
        </div>
    `;
}
