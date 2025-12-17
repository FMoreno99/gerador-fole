import React, { useState, useRef } from 'react';

const BellowsGenerator = () => {
  // --- ESTADOS (Configurações em CM) ---
  const [params, setParams] = useState({
    lensWidthCm: 19,    // Lado da Câmera (Frente)
    filmWidthCm: 24,    // Lado do PC (Fundo)
    extensionCm: 40,    // Comprimento total
    foldSizeCm: 2.0,    // Largura da dobra (2cm é um bom padrão)
    mode: 'single'      // 'single' (1 lado) ou 'full' (4 lados unidos)
  });

  const svgRef = useRef(null);

  // --- CONVERSÃO E CÁLCULOS (Internamente em MM para precisão) ---
  const lensWidth = params.lensWidthCm * 10;
  const filmWidth = params.filmWidthCm * 10;
  const extension = params.extensionCm * 10;
  const foldSize = params.foldSizeCm * 10;
  const tabWidth = 15; // Aba de cola de 15mm (1.5cm)

  // Altura "real" do papel necessária para cobrir a extensão
  const paperHeight = extension * 1.4; 
  
  // Ajusta para ter número par de dobras
  const numFolds = Math.floor(paperHeight / foldSize / 2) * 2;
  const actualHeight = numFolds * foldSize;

  // --- CÁLCULO GEOMÉTRICO (Ângulo do Trapézio) ---
  const widthDiffPerSide = (filmWidth - lensWidth) / 2;
  const slantAngleRad = Math.atan(widthDiffPerSide / actualHeight);
  const slantAngleDeg = slantAngleRad * (180 / Math.PI);

  // --- FUNÇÃO PARA GERAR UM TRAPÉZIO ---
  const renderTrapezoid = (index, offsetX = 0, rotation = 0) => {
    const lines = [];
    
    for (let i = 0; i <= numFolds; i++) {
      const progress = i / numFolds;
      const currentWidth = lensWidth + (filmWidth - lensWidth) * progress;
      const y = i * foldSize;
      const xLeft = -currentWidth / 2;
      const xRight = currentWidth / 2;

      // Linhas de dobra
      lines.push(
        <line
          key={`line-${index}-${i}`}
          x1={xLeft} y1={y}
          x2={xRight} y2={y}
          stroke={i % 2 === 0 ? "blue" : "red"}
          strokeWidth="1"
          strokeDasharray={i % 2 === 0 ? "" : "5,5"}
          vectorEffect="non-scaling-stroke"
        />
      );
    }

    // Aba de Colagem
    const showTab = params.mode === 'single' || index === 3; 
    let tabElement = null;
    
    if (showTab) {
        const tabTopX = (lensWidth / 2);
        const tabBottomX = (filmWidth / 2);
        tabElement = (
            <polygon 
                points={`${tabTopX},0 ${tabTopX + tabWidth},0 ${tabBottomX + tabWidth},${actualHeight} ${tabBottomX},${actualHeight}`}
                fill="#e0e0e0" stroke="gray" strokeDasharray="4,2"
            />
        );
    }

    return (
      <g key={`trap-${index}`} transform={`translate(${offsetX}, 0) rotate(${rotation})`}>
        {tabElement}
        <polygon 
            points={`${-lensWidth/2},0 ${lensWidth/2},0 ${filmWidth/2},${actualHeight} ${-filmWidth/2},${actualHeight}`}
            fill="none" stroke="black" strokeWidth="2"
        />
        {lines}
        {index === 0 && (
             <text x="0" y={actualHeight / 2} textAnchor="middle" fill="#ccc" fontSize="40" opacity="0.5">LADO 1</text>
        )}
      </g>
    );
  };

  // --- RENDERIZAÇÃO DO SVG FINAL ---
  const renderContent = () => {
    if (params.mode === 'single') {
        return renderTrapezoid(0, filmWidth / 2 + 50, 0);
    } else {
        const rotationStep = 2 * slantAngleDeg;
        const radius = (lensWidth / 2) / Math.tan(slantAngleRad);
        const pivotY = -radius; 

        return [0, 1, 2, 3].map(i => {
            const angle = (i - 1.5) * rotationStep;
            return (
                <g key={i} transform={`rotate(${angle}, 0, ${pivotY})`}>
                    {renderTrapezoid(i, 0, 0)}
                </g>
            );
        });
    }
  };

  // --- DOWNLOAD ---
  const downloadSVG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `molde_fole_${params.mode}_${params.lensWidthCm}x${params.filmWidthCm}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const canvasWidth = params.mode === 'single' ? filmWidth + 100 : filmWidth * 5;
  const canvasHeight = actualHeight + 200;
  
  const viewBox = params.mode === 'single' 
    ? `0 0 ${canvasWidth} ${canvasHeight}`
    : `${-canvasWidth/2} ${-100} ${canvasWidth} ${canvasHeight}`;

  // --- ESTILOS PARA INPUTS (Para garantir texto preto) ---
  const inputStyle = { width: '100%', padding: '8px', marginTop: '5px', color: '#333', border: '1px solid #ccc', borderRadius: '4px' };
  const labelStyle = { display: 'block', marginBottom: '15px', color: '#333', fontWeight: '500' };

  return (
    <div style={{ 
        height: '100vh', // Ocupa 100% da altura da tela
        display: 'flex', 
        flexDirection: 'column', 
        padding: '20px', 
        boxSizing: 'border-box', 
        fontFamily: 'sans-serif',
        color: '#333' // Força cor de texto escura geral
    }}>
      <h1 style={{fontSize: '24px', marginBottom: '20px', flexShrink: 0}}>Gerador de Fole </h1>
      
      {/* Container Principal usando FLEXBOX para esticar */}
      <div style={{ display: 'flex', gap: '30px', flex: 1, overflow: 'hidden' }}>
        
        {/* --- CONTROLES (Barra Lateral Esquerda) --- */}
        <div style={{ 
            background: '#f8f9fa', 
            padding: '25px', 
            borderRadius: '12px', 
            width: '350px', // Largura fixa para o painel
            overflowY: 'auto',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
            display: 'flex',
            flexDirection: 'column'
        }}>
          
          <div style={{ marginBottom: '25px', paddingBottom: '20px', borderBottom: '1px solid #e0e0e0' }}>
            <label style={labelStyle}>Tipo de Molde:</label>
            <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                    onClick={() => setParams({...params, mode: 'single'})}
                    style={{
                        padding: '12px', flex: 1, fontWeight: 'bold',
                        background: params.mode === 'single' ? '#007bff' : '#e9ecef',
                        color: params.mode === 'single' ? '#fff' : '#495057',
                        border: 'none', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s'
                    }}
                >
                    Individual (A4/A3)
                </button>
                <button 
                    onClick={() => setParams({...params, mode: 'full'})}
                    style={{
                        padding: '12px', flex: 1, fontWeight: 'bold',
                        background: params.mode === 'full' ? '#007bff' : '#e9ecef',
                        color: params.mode === 'full' ? '#fff' : '#495057',
                        border: 'none', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s'
                    }}
                >
                    Completo (Plotter)
                </button>
            </div>
          </div>

          <label style={labelStyle}>
            Lado Menor (Frente/Câmera) [cm]:
            <input type="number" step="0.5" value={params.lensWidthCm} onChange={(e) => setParams({...params, lensWidthCm: Number(e.target.value)})} style={inputStyle} />
          </label>

          <label style={labelStyle}>
            Lado Maior (Fundo/PC) [cm]:
            <input type="number" step="0.5" value={params.filmWidthCm} onChange={(e) => setParams({...params, filmWidthCm: Number(e.target.value)})} style={inputStyle} />
          </label>

          <label style={labelStyle}>
            Comprimento Total [cm]:
            <input type="number" value={params.extensionCm} onChange={(e) => setParams({...params, extensionCm: Number(e.target.value)})} style={inputStyle} />
          </label>

          <label style={labelStyle}>
            Tamanho da Dobra [cm]:
            <input type="number" step="0.5" value={params.foldSizeCm} onChange={(e) => setParams({...params, foldSizeCm: Number(e.target.value)})} style={inputStyle} />
          </label>

          <div style={{ marginTop: 'auto', paddingTop: '20px' }}>
            <button 
                onClick={downloadSVG}
                style={{ 
                width: '100%', padding: '15px', 
                background: '#28a745', color: 'white', border: 'none', 
                borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px',
                boxShadow: '0 4px 6px rgba(40, 167, 69, 0.2)'
                }}
            >
                BAIXAR ARQUIVO SVG
            </button>
          </div>
        </div>

        {/* --- PREVIEW (Área Direita que Estica) --- */}
        <div style={{ 
            flex: 1, // Toma todo o espaço restante
            border: '1px solid #e0e0e0', 
            background: 'white', 
            borderRadius: '12px',
            overflow: 'hidden', 
            display: 'flex', 
            flexDirection: 'column',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
        }}>
            <div style={{padding: '15px', borderBottom: '1px solid #eee', fontSize: '14px', color: '#666', background: '#fcfcfc', fontWeight: '500'}}>
                Preview em Tempo Real (Linha Azul: Montanha | Linha Vermelha: Vale | Cinza: Área de Cola)
            </div>
            <div style={{flex: 1, overflow: 'auto', padding: '20px', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#ffffff'}}>
                <svg 
                    ref={svgRef}
                    width={canvasWidth} 
                    height={canvasHeight} 
                    viewBox={viewBox}
                    style={{ maxWidth: '100%', maxHeight: '100%', border: '1px dashed #ddd' }} // Responsivo dentro do container
                >
                    {renderContent()}
                </svg>
            </div>
        </div>
      </div>
    </div>
  );
};

export default BellowsGenerator;