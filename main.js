// Главный файл приложения
let generator;
let renderer;
let currentData = null;

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('mainCanvas');
    renderer = new PlanRenderer(canvas);
    generator = new PlanGenerator();

    renderer.onObjectClick = handleObjectClick;

    document.getElementById('generateBtn').addEventListener('click', () => {
        generateNewPlan();
    });

    document.getElementById('resetViewBtn').addEventListener('click', () => {
        resetView();
    });

    generateNewPlan();
});

function generateNewPlan() {
    currentData = generator.generate();
    renderer.data = currentData;
    resetView();
}

function resetView() {
    const container = renderer.canvas.parentElement;
    const plotW = CONFIG.plotWidth * CONFIG.baseScale;
    const plotH = CONFIG.plotHeight * CONFIG.baseScale;

    // Немного уменьшаем, чтобы было видно весь участок с запасом
    renderer.scale = Math.min(container.clientWidth / plotW, container.clientHeight / plotH) * 0.88;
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
        case 'flower': html = generateFlowerInfo(obj); break;
        case 'flowerBed': html = generateFlowerBedInfo(obj); break;
        case 'tree': html = generateTreeInfo(obj); break;
        case 'school': html = generateSchoolInfo(obj); break;
        case 'path': html = generatePathInfo(obj); break;
        case 'entrance': html = generateEntranceInfo(obj); break;
        case 'sportsGround': html = generateSportsGroundInfo(obj); break;
        case 'bench': html = generateBenchInfo(obj); break;
        default: html = '<p>Неизвестный объект</p>';
    }

    infoContent.innerHTML = html;
    // Прокрутить вверх
    document.getElementById('infoPanel').scrollTop = 0;
}

function generateFlowerInfo(flower) {
    const ft = flower.flowerType;
    const bed = flower.parentBed;
    const pi = Math.PI.toFixed(2);

    return `
        <div class="info-section">
            <h3>🌸 ${ft.name}</h3>
            <p><strong>Цвет:</strong> <span style="display:inline-block;width:20px;height:20px;background:${flower.color};border-radius:50%;vertical-align:middle;border:1px solid #555;"></span></p>
            <p><strong>Координаты:</strong> (${flower.x.toFixed(1)}м; ${flower.y.toFixed(1)}м)</p>
        </div>
        <div class="info-section">
            <h3>📐 Расчёты клумбы</h3>
            <div class="formula">
                <strong>Площадь клумбы:</strong><br>
                S = π × r² = ${pi} × ${bed.radius.toFixed(1)}²<br>
                S ≈ ${(Math.PI * bed.radius * bed.radius).toFixed(1)} м²
            </div>
            <div class="formula">
                <strong>Длина окружности:</strong><br>
                C = 2 × π × r = 2 × ${pi} × ${bed.radius.toFixed(1)}<br>
                C ≈ ${(2 * Math.PI * bed.radius).toFixed(1)} м
            </div>
            <p class="result">Цветов на клумбе: ~${Math.floor((bed.radius * bed.radius * Math.PI) / (ft.spacing * ft.spacing))} шт.</p>
        </div>
        <div class="info-section">
            <h3>📝 Факты</h3>
            <div class="fact">${ft.fact}</div>
            <div class="fact">💧 Располагайте цветы на расстоянии ${ft.spacing}м друг от друга для нормального роста.</div>
            <div class="fact">🌱 ${ft.plantingTip}</div>
        </div>
    `;
}

function generateFlowerBedInfo(bed) {
    const ft = bed.flowerType;
    const pi = Math.PI.toFixed(2);

    let area, circumference;
    if (bed.shape === 'ellipse') {
        area = Math.PI * bed.ellipseRadiusX * bed.ellipseRadiusY;
        circumference = Math.PI * (3 * (bed.ellipseRadiusX + bed.ellipseRadiusY) -
            Math.sqrt((3 * bed.ellipseRadiusX + bed.ellipseRadiusY) * (bed.ellipseRadiusX + 3 * bed.ellipseRadiusY)));
    } else {
        area = Math.PI * bed.radius * bed.radius;
        circumference = 2 * Math.PI * bed.radius;
    }

    return `
        <div class="info-section">
            <h3>🌺 ${bed.label}</h3>
            <p><strong>Форма:</strong> ${bed.shape === 'circle' ? 'Круг' : 'Эллипс'}</p>
            <p><strong>Центр:</strong> (${bed.x.toFixed(1)}м; ${bed.y.toFixed(1)}м)</p>
        </div>
        <div class="info-section">
            <h3>📐 Геометрия (9 класс)</h3>
            ${bed.shape === 'circle' ? `
                <div class="formula">
                    r = ${bed.radius.toFixed(1)} м, d = 2r = ${(2 * bed.radius).toFixed(1)} м
                </div>
                <div class="formula">
                    S = πr² = ${pi} × ${bed.radius.toFixed(1)}² = <span class="result">${area.toFixed(1)} м²</span>
                </div>
                <div class="formula">
                    C = 2πr = 2 × ${pi} × ${bed.radius.toFixed(1)} = <span class="result">${circumference.toFixed(1)} м</span>
                </div>
            ` : `
                <div class="formula">
                    a = ${bed.ellipseRadiusX.toFixed(1)} м, b = ${bed.ellipseRadiusY.toFixed(1)} м
                </div>
                <div class="formula">
                    S = πab = ${pi} × ${bed.ellipseRadiusX.toFixed(1)} × ${bed.ellipseRadiusY.toFixed(1)} = <span class="result">${area.toFixed(1)} м²</span>
                </div>
                <div class="formula">
                    C ≈ π(3(a+b) - √((3a+b)(a+3b))) = <span class="result">${circumference.toFixed(1)} м</span>
                </div>
            `}
            <p class="result">Количество цветов: ~${Math.floor(area / (ft.spacing * ft.spacing))} шт.</p>
        </div>
        <div class="info-section">
            <h3>📚 Советы</h3>
            <div class="fact">${ft.fact}</div>
            <div class="fact">${ft.plantingTip}</div>
            <div class="fact">Начинайте посадку от центра по спирали — так цветы будут расположены равномерно.</div>
            <div class="fact">Клумбу располагайте на солнечном месте — минимум 6 часов солнца в день.</div>
        </div>
    `;
}

function generateTreeInfo(tree) {
    const pi = Math.PI.toFixed(2);
    const crownArea = Math.PI * tree.crownRadius * tree.crownRadius;

    return `
        <div class="info-section">
            <h3>🌳 ${tree.treeType.name}</h3>
            <p><strong>Возраст:</strong> ~${tree.age} лет</p>
            <p><strong>Координаты:</strong> (${tree.x.toFixed(1)}м; ${tree.y.toFixed(1)}м)</p>
        </div>
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                Радиус кроны: ${tree.crownRadius.toFixed(1)} м<br>
                S = πr² = ${pi} × ${tree.crownRadius.toFixed(1)}² = <span class="result">${crownArea.toFixed(1)} м²</span>
            </div>
            <div class="formula">Высота ствола: ~${tree.trunkHeight} м</div>
        </div>
        <div class="info-section">
            <h3>📝 Факты</h3>
            <div class="fact">Одно дерево выделяет кислорода на 3 человек в день.</div>
            <div class="fact">Сажайте деревья не ближе 5 м от зданий.</div>
            <div class="fact">Деревья снижают температуру на 2-8°C в жару.</div>
            <div class="fact">Яма для посадки — в 2-3 раза шире корневого кома.</div>
        </div>
    `;
}

function generateSchoolInfo(school) {
    const area = school.width * school.height;
    const perimeter = 2 * (school.width + school.height);

    return `
        <div class="info-section">
            <h3>🏫 Здание школы</h3>
            <p><strong>Этажность:</strong> ${school.floors}</p>
            <p><strong>Размеры:</strong> ${school.width.toFixed(1)}м × ${school.height.toFixed(1)}м</p>
        </div>
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                S = a × b = ${school.width.toFixed(1)} × ${school.height.toFixed(1)} = <span class="result">${area.toFixed(1)} м²</span>
            </div>
            <div class="formula">
                P = 2(a + b) = 2 × (${school.width.toFixed(1)} + ${school.height.toFixed(1)}) = <span class="result">${perimeter.toFixed(1)} м</span>
            </div>
            ${school.floors > 1 ? `<div class="formula">Общая площадь: ${area.toFixed(1)} × ${school.floors} = <span class="result">${(area * school.floors).toFixed(1)} м²</span></div>` : ''}
        </div>
        <div class="info-section">
            <h3>📚 Факты</h3>
            <div class="fact">Площадь класса — 50-60 м², норма 2.5 м² на ученика.</div>
            <div class="fact">Окна должны выходить на восток или юг.</div>
            <div class="fact">Высота потолков — не менее 3 м.</div>
        </div>
    `;
}

function generatePathInfo(path) {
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
            <p><strong>Тип:</strong> ${path.category === 'main' ? 'Главная' : path.category === 'loop' ? 'Кольцевая' : 'Второстепенная'}</p>
            <p><strong>Ширина:</strong> ${path.width.toFixed(1)} м</p>
        </div>
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                L = Σ √(Δx² + Δy²) ≈ <span class="result">${totalLength.toFixed(1)} м</span>
            </div>
            <div class="formula">
                S = L × w = ${totalLength.toFixed(1)} × ${path.width.toFixed(1)} ≈ <span class="result">${area.toFixed(1)} м²</span>
            </div>
        </div>
        <div class="info-section">
            <h3>📚 Факты</h3>
            <div class="fact">Оптимальная ширина дорожек — 1.5-2 м.</div>
            <div class="fact">Уклон — не более 5% для стока воды.</div>
            <div class="fact">Покрытие: асфальт, тротуарная плитка или гравий.</div>
        </div>
    `;
}

function generateEntranceInfo(entrance) {
    const area = entrance.width * entrance.height;

    return `
        <div class="info-section">
            <h3>🚪 Вход на территорию</h3>
            <p><strong>Ширина:</strong> ${entrance.width} м</p>
            <p><strong>От левого края:</strong> ${entrance.x} м</p>
        </div>
        <div class="info-section">
            <h3>📐 Расчёты</h3>
            <div class="formula">
                S = ${entrance.width} × ${entrance.height} = <span class="result">${area} м²</span>
            </div>
        </div>
        <div class="info-section">
            <h3>📚 Факты</h3>
            <div class="fact">Ширина ворот — не менее 3-4 м для школьного участка.</div>
            <div class="fact">Вход должен быть хорошо освещён и обозначен.</div>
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
                S = ${obj.width.toFixed(1)} × ${obj.height.toFixed(1)} = <span class="result">${area.toFixed(1)} м²</span>
            </div>
            <div class="formula">
                P = 2 × (${obj.width.toFixed(1)} + ${obj.height.toFixed(1)}) = <span class="result">${perimeter.toFixed(1)} м</span>
            </div>
        </div>
        <div class="info-section">
            <h3>📚 Факты</h3>
            <div class="fact">Минимальный размер баскетбольной площадки — 28 × 15 м.</div>
            <div class="fact">Для школьного участка — минимум одна спортплощадка.</div>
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
                S = ${obj.width} × ${obj.height} = <span class="result">${(obj.width * obj.height).toFixed(2)} м²</span>
            </div>
        </div>
        <div class="info-section">
            <h3>📚 Факты</h3>
            <div class="fact">Стандартная длина — 1.5-2 м.</div>
            <div class="fact">Скамейки лучше располагать в тенистых местах.</div>
        </div>
    `;
}
