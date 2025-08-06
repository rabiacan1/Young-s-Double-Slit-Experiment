"use strict"; //yazım hatalarını ve tanımsız değişkenleri görmek için

// dalga boyu aralığını görünür bölgede seçiyoruz..
const wavelength = 500e-9; //500nm= 500 x 10^-9 m  //bilerek görünür bölgede seçtik
//yarıklar arası mesafe
const slitDistance = 1e-3;
//tek yarık genişliği (a)
const slitWidth = 0.2e-3;
//yarıklar ile ekran arası mesafe
const screenDistance = 1.0;
//maks şiddet
const I0 = 1;
//dalga sayısı
const k = 2 * Math.PI / wavelength;
//ekrandaki y aralığı
const yRange = 0.01;
//hesaplanacak nokta sayısı
const numPoints = 1000; //yani toplam kaç farklı y konumunda hesaplama yapılacağı

// Ek fiziksel parametreler
const c = 3e8; // ışık hızı
const omega = 2 * Math.PI * c / wavelength; // açısal frekans

//----DALGA CEPHESİ(WAVEFRONT ÇİZİMİ---)
const svg = document.getElementById("wave-svg"); //svg elementini seçtik, çizim yapılacak alan
const centerX = 300; //artık wave source 600px genişliğinde
//yaylar arası mesafe
const spacing = 15;
//toplam kaç yay çizeceğimiz
const numberOfWaves = 10;

// Yarık pozisyonları (SVG koordinatlarında)
const slit1Y = 140;
const slit2Y = 260;
const slitX = 380;

//svg ile animasyonlu yay çizimi
function describeArc(x, y, radius, startAngle, endAngle) {
    const start = polarToCartesian(x, y, radius, endAngle);
    const end = polarToCartesian(x, y, radius, startAngle); //çizmeye saat yöünün tersinden başlıyoruz

    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

    const d = [
        "M", start.x, start.y, //"M" MoveTo anlamına gelir. x'ten başlayarak y'ye gider
        "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y //"A" komutu yay çizdirir
    ].join(" ");
    return d;
}

function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
    const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;

    return {
        x: centerX + radius * Math.cos(angleInRadians),
        y: centerY + radius * Math.sin(angleInRadians)
    };
} //bu fonksiyon bir kutupsal koordinatı kartezyen bir koordinata dönüştürür

// Işık kaynağı
function drawLightSource() {
    const lightSourceX = 50;
    const lightSourceY = 200;

    const light = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    light.setAttribute("cx", lightSourceX);
    light.setAttribute("cy", lightSourceY);
    light.setAttribute("r", 10);
    light.setAttribute("fill", "gold");
    light.setAttribute("stroke", "orange");
    light.setAttribute("stroke-width", "2");
    svg.appendChild(light);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", lightSourceX + 15);
    label.setAttribute("y", lightSourceY + 5);
    label.setAttribute("fill", "white");
    label.setAttribute("font-size", "12");
    label.setAttribute("font-family", "sans-serif");
    label.textContent = "Light Source";
    svg.appendChild(label);
}

//dalgaların animasyon kısmı
let waveFrame = 0; //animasyon karesi
const waveSpacing = 25; //dalgalar arası boşluk
const maxWaveRadius = 300; //max dalga yarıçapı

function animateWaveFronts() {
    // önceki yayları temizle
    document.querySelectorAll(".wave").forEach(w => w.remove());

    // her yarıktan dalga 
    const slits = [
        { x: slitX, y: slit1Y + 7.5 }, // yarık merkezleri
        { x: slitX, y: slit2Y + 7.5 }
    ];

    const numFronts = 8; //her yarıktan çıkan dalga cephesi sayısı

    slits.forEach((slit, slitIndex) => {
        for (let i = 0; i < numFronts; i++) {
            const radius = (waveFrame + i * waveSpacing) % maxWaveRadius;
            if (radius < 5) continue;

            const arcPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
            arcPath.setAttribute("d", describeArc(slit.x, slit.y, radius, 0, 180));
            arcPath.setAttribute("stroke", slitIndex === 0 ? "#87CEEB" : "#98FB98");
            arcPath.setAttribute("stroke-width", "1.5");
            arcPath.setAttribute("fill", "none");
            arcPath.setAttribute("class", "wave");
            arcPath.setAttribute("opacity", Math.max(0.2, 1 - radius / maxWaveRadius));

            svg.appendChild(arcPath);
        }
    });

    waveFrame += 2; //animasyon hızı
    requestAnimationFrame(animateWaveFronts);
}

// Girişim desenini hesapla
function calculateInterferencePattern() {
    const yValues = [];
    const intensityValues = [];
    const yMin = -0.01;
    const yMax = 0.01;
    const steps = 1000;

    for (let i = 0; i <= steps; i++) {
        const y = yMin + (i / steps) * (yMax - yMin);
        
        // Her yarıktan gelen yol farkları
        const r1 = Math.sqrt(Math.pow(screenDistance, 2) + Math.pow(y - slitDistance / 2, 2));
        const r2 = Math.sqrt(Math.pow(screenDistance, 2) + Math.pow(y + slitDistance / 2, 2));
        
        // Faz farkı
        const phaseDiff = k * (r2 - r1);
        
        // İki yarık girişimi (Young formülü) - DÜZELTİLMİŞ
        const interference = 4 * Math.cos(phaseDiff / 2) ** 2;
        
        // Tek yarık difraksiyon zarfı
        const beta = (Math.PI * slitWidth * y) / (wavelength * screenDistance);
        const diffraction = beta !== 0 ? (Math.sin(beta) / beta) ** 2 : 1;
        
        // Toplam şiddet
        const intensity = I0 * interference * diffraction;

        yValues.push(y * 1000); //mm olarak
        intensityValues.push(intensity);
    }

    return { yValues, intensityValues };
}

// Başlangıç grafik
function initializePlot() {
    const { yValues, intensityValues } = calculateInterferencePattern();

    Plotly.newPlot('plot-graph', [{
        x: intensityValues,
        y: yValues,
        mode: 'lines',
        line: {
            color: 'rgb(31, 119, 180)',
            width: 2
        },
        name: 'Interference Pattern'
    }], {
        title: {
            text: "Young's Double Slit Interference Pattern<br><sub>ψ = cos(kr₁ - ωt) + cos(kr₂ - ωt)</sub>",
            font: { size: 16, color: '#2c3e50' }
        },
        xaxis: {
            title: "Relative Intensity",
            gridcolor: 'rgba(128,128,128,0.2)',
            showgrid: true
        },
        yaxis: {
            title: "Position y (mm)",
            gridcolor: 'rgba(128,128,128,0.2)',
            showgrid: true
        },
        plot_bgcolor: 'rgba(255,255,255,0.9)',
        paper_bgcolor: 'rgba(255,255,255,0.9)',
        margin: { l: 60, r: 40, t: 80, b: 60 }
    });
}

//Animasyon
let t = 0;

function animateInterference() {
    t += 0.05;
    const { yValues } = calculateInterferencePattern();
    const animatedIntensity = [];

    const yMin = -0.01;
    const yMax = 0.01;
    const steps = 1000;

    for (let i = 0; i <= steps; i++) {
        const y = yMin + (i / steps) * (yMax - yMin);

        const r1 = Math.sqrt(screenDistance ** 2 + (y - slitDistance / 2) ** 2);
        const r2 = Math.sqrt(screenDistance ** 2 + (y + slitDistance / 2) ** 2);

        // Gerçek zamanlı dalga fonksiyonları
        const psi1 = Math.cos(k * r1 - omega * t);
        const psi2 = Math.cos(k * r2 - omega * t);

        // Difraksiyon zarfı
        const beta = (Math.PI * slitWidth * y) / (wavelength * screenDistance);
        const diffraction = beta !== 0 ? Math.sin(beta) / beta : 1;

        const psiTotal = (psi1 + psi2) * diffraction;
        const intensity = psiTotal * psiTotal;

        animatedIntensity.push(intensity);
    }

    Plotly.update('plot-graph', {
        x: [animatedIntensity]
    });

    requestAnimationFrame(animateInterference);
}

// Başlatma fonksiyonu
function startSimulation() {
    drawLightSource();
    initializePlot();
    animateWaveFronts();
    setTimeout(animateInterference, 1000); // 1 saniye sonra başlat
}