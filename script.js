// ============================================================
// SPIN THE WHEEL - script.js
// Uses <canvas> for pixel-perfect segment text placement
// ============================================================

const canvas  = document.getElementById('wheel');
const ctx     = canvas.getContext('2d');
const itemInput    = document.getElementById('item-input');
const addBtn       = document.getElementById('add-btn');
const itemsList    = document.getElementById('items-list');
const spinBtn      = document.getElementById('spin-btn');
const resultDisplay = document.getElementById('result');

// --- State ---
let items   = [];
let currentRotation = 0; // tracks total rotation in radians (so spins accumulate)
let spinning = false;

// Pastel colors matching CSS variables
const colors = [
    "#f8bbd0", // pink
    "#e1bee7", // lavender
    "#b3e5fc", // sky blue
    "#c8e6c9", // mint
    "#fff9c4", // yellow
    "#ffe0b2", // peach
    "#f0f4c3", // lime
    "#d7ccc8"  // blush grey
];

// ============================================================
// DRAW WHEEL ON CANVAS
// ============================================================
function drawWheel(rotationAngle) {
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = w / 2 - 2; // slight inset so border isn't clipped

    ctx.clearRect(0, 0, w, h);

    if (items.length === 0) {
        // Draw a blank grey circle when no items
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#c0c0c0';
        ctx.fill();
        return;
    }

    const segAngle = (Math.PI * 2) / items.length;

    items.forEach((item, index) => {
        const startAngle = rotationAngle + index * segAngle;
        const endAngle   = startAngle + segAngle;
        const midAngle   = startAngle + segAngle / 2;

        // --- Draw slice ---
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = colors[index % colors.length];
        ctx.fill();

        // --- Slice border lines ---
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.strokeStyle = 'rgba(0,0,0,0.15)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // --- Draw text ---
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(midAngle);

        // How far from center the text sits (70% of radius)
        const textRadius = radius * 0.60;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Dynamically size font based on segment count and text length
        const maxFontSize = 20;
        const minFontSize = 9;
        // Shorter font for more items or longer labels
        const byItems = Math.max(minFontSize, maxFontSize - items.length * .5);
        const byLength = item.length > 8 ? Math.max(minFontSize, byItems - 3) : byItems;
        const fontSize = Math.round(byLength);

        ctx.font = `bold ${fontSize}px 'VT323', 'Courier New', monospace`;

        // Measure and clip long text with ellipsis
        const maxWidth = textRadius * 0.85;
        let label = item;
        while (ctx.measureText(label).width > maxWidth && label.length > 1) {
            label = label.slice(0, -1);
        }
        if (label !== item) label = label.slice(0, -1) + '…';

        // Subtle text shadow for readability
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur  = 2;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;

        ctx.fillStyle = '#000';
        ctx.fillText(label, textRadius, 0);

        ctx.restore();
    });
}

// ============================================================
// ADD ITEM
// ============================================================
function addItem() {
    const value = itemInput.value.trim();

    if (value && !items.includes(value)) {
        items.push(value);
        updateItemsList();
        drawWheel(currentRotation);
        itemInput.value = '';
        spinBtn.disabled = items.length < 2;
    }
}

// ============================================================
// REMOVE ITEM
// ============================================================
function removeItem(index) {
    items.splice(index, 1);
    updateItemsList();
    drawWheel(currentRotation);
    spinBtn.disabled = items.length < 2;
}

// ============================================================
// UPDATE SIDEBAR ITEM LIST
// ============================================================
function updateItemsList() {
    itemsList.innerHTML = '';

    items.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'item-tag';

        const span = document.createElement('span');
        span.textContent = item;

        const btn = document.createElement('button');
        btn.className = 'remove-btn';
        btn.textContent = '✕';
        btn.onclick = () => removeItem(index);

        div.appendChild(span);
        div.appendChild(btn);
        itemsList.appendChild(div);
    });
}

// ============================================================
// SPIN WHEEL
// ============================================================
function spinWheel() {
    if (spinning || items.length < 2) return;

    spinning = true;
    resultDisplay.textContent = '';
    resultDisplay.classList.remove('winner');
    spinBtn.disabled = true;

    const segAngle = (Math.PI * 2) / items.length;

    // Pick a random winning segment
    const winningIndex = Math.floor(Math.random() * items.length);

    // Extra full rotations for drama (5–14 full spins)
    const extraSpins = (5 + Math.floor(Math.random() * 10)) * Math.PI * 2;

    // Target: pointer is at the RIGHT (angle 0 in canvas = 3 o'clock)
    // We want the center of winningIndex's segment to land at angle 0
    // Segment center from rotation 0 = winningIndex * segAngle + segAngle/2
    // We need that to equal 0 (mod 2π), so we rotate by -(winningIndex * segAngle + segAngle/2)
    const targetRotation = -(winningIndex * segAngle + segAngle / 2);

    // Total rotation: spin it around many times, then land on target
    // We calculate how much MORE we need to spin from currentRotation
    const totalTarget = targetRotation - (currentRotation % (Math.PI * 2)) + extraSpins;
    const finalRotation = currentRotation + totalTarget;

    // Animate with easeOut
    const duration = 4000; // ms
    const startTime = performance.now();
    const startRotation = currentRotation;

    function animate(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Cubic ease-out
        const eased = 1 - Math.pow(1 - progress, 3);

        currentRotation = startRotation + (finalRotation - startRotation) * eased;
        drawWheel(currentRotation);

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            // Done spinning
            currentRotation = finalRotation;
            spinning = false;
            spinBtn.disabled = false;

            resultDisplay.textContent = `Winner: ${items[winningIndex]}`;
            resultDisplay.classList.add('winner');
        }
    }

    requestAnimationFrame(animate);
}

// ============================================================
// EVENT LISTENERS
// ============================================================
addBtn.addEventListener('click', addItem);

itemInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        addItem();
    }
});

spinBtn.addEventListener('click', spinWheel);

// ============================================================
// INIT — default items
// ============================================================
items = ['Pizza', 'Burger', 'Sushi', 'Tacos', 'Salad'];
updateItemsList();
drawWheel(currentRotation);
spinBtn.disabled = items.length < 2;