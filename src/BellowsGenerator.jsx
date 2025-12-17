import React, { useState, useMemo } from 'react';

const BellowsGenerator = () => {
  // Configurações iniciais (em milímetros)
  const [config, setConfig] = useState({
    frontSize: 60,   // Tamanho da lente (mm)
    backSize: 120,   // Tamanho do filme (mm)
    length: 150,     // Extensão máxima (mm)
    folds: 10,       // Quantidade de dobras
    ribWidth: 10     // Largura de cada "gomo" (opcional, ou calculado auto)
  });

  // Cálculos Geométricos
  const geometry = useMemo(() => {
    const { frontSize, backSize, length, folds } = config;
    
    // 1. Calcular a altura inclinada (Slant Height) usando Pitágoras
    // Diferença de largura dividida por 2 (apenas um lado)
    const diff = (backSize - frontSize) / 2;
    const slantHeight = Math.sqrt((length ** 2) + (diff ** 2));

    // 2. Calcular os Raios do arco (Semelhança de triângulos)
    // R_inner / frontSize = R_outer / backSize
    const rInner = (slantHeight * frontSize) / (backSize - frontSize);
    const rOuter = rInner + slantHeight;

    // 3. Calcular o Ângulo Total do "Leque"
    // O comprimento do arco externo deve ser igual ao perímetro da base traseira (4 lados)
    const perimeterBack = backSize * 4;
    const angleRadians = perimeterBack / rOuter;
    const angleDegrees = (angleRadians * 180) / Math.PI;

    // Ajuste para centralizar o desenho no SVG
    const viewBoxSize = rOuter * 2.5;
    const center = viewBoxSize / 2;

    return { rInner, rOuter, angleDegrees, angleRadians, center, viewBoxSize, slantHeight };
  }, [config]);

  // Função auxiliar: Polar para Cartesiano (converte raio/ângulo em X/Y)
  const getPoint = (radius, angleInDegrees) => {
    // Rotacionamos -90 graus para o cone começar apontando para cima
    const angleInRad = (angleInDegrees - 90) * (Math.PI / 180);
    return {
      x: geometry.center + (radius * Math.cos(angleInRad)),
      y: geometry.center + (radius * Math.sin(angleInRad))
    };
  };

  // Gerar as linhas de dobra (conêntricas)
  const renderFolds = () => {
    const lines = [];
    const step = (geometry.rOuter - geometry.rInner) / config.folds;
    
    // O ângulo total é dividido por 4 (os 4 lados da câmera) + uma aba de colagem
    const sideAngle = geometry.angleDegrees / 4; 

    // Desenhar arcos das dobras
    for (let i = 0; i <= config.folds; i++) {
      const r = geometry.rInner + (i * step);
      // Ponto inicial do arco (ângulo 0)
      const start = getPoint(r, 0);
      // Ponto final do arco (ângulo total)
      const end = getPoint(r, geometry.angleDegrees);
      
      // Comando SVG para Arco: M (Move) ... A (Arc) ...
      // A rx ry x-axis-rotation large-arc-flag sweep-flag x y
      const pathData = `
        M ${start.x} ${start.y}
        A ${r} ${r} 0 0 1 ${end.x} ${end.y}
      `;
      
      lines.push(
        <path 
          key={`fold-${i}`} 
          d={pathData} 
          fill="none" 
          stroke={i % 2 === 0 ? "blue" : "red"} // Alterna Vale/Montanha
          strokeWidth="1"
          strokeDasharray={i % 2 !== 0 ? "5,5" : ""} // Tracejado para dobras opostas
        />
      );
    }
    return lines;
  };

  // Gerar as linhas radiais (que separam os lados da câmera)
  const renderSides = () => {
    const lines = [];
    const sideAngle = geometry.angleDegrees / 4;

    for (let i = 0; i <= 4; i++) {
      const angle = i * sideAngle;
      const start = getPoint(geometry.rInner, angle);
      const end = getPoint(geometry.rOuter, angle);

      lines.push(
        <line
          key={`side-${i}`}
          x1={start.x} y1={start.y}
          x2={end.x} y2={end.y}
          stroke="black"
          strokeWidth="2"
        />
      );
    }
    return lines;
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2>Gerador de Fole Cônico (Tapered Bellows)</h2>
      
      {/* Controles */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <label>
          Frente (mm): <br/>
          <input type="number" value={config.frontSize} onChange={(e) => setConfig({...config, frontSize: Number(e.target.value)})} />
        </label>
        <label>
          Trás (mm): <br/>
          <input type="number" value={config.backSize} onChange={(e) => setConfig({...config, backSize: Number(e.target.value)})} />
        </label>
        <label>
          Comprimento (mm): <br/>
          <input type="number" value={config.length} onChange={(e) => setConfig({...config, length: Number(e.target.value)})} />
        </label>
        <label>
          Nº de Dobras: <br/>
          <input type="number" value={config.folds} onChange={(e) => setConfig({...config, folds: Number(e.target.value)})} />
        </label>
      </div>

      {/* Área do Desenho SVG */}
      <div style={{ border: '1px solid #ccc', overflow: 'auto' }}>
        <svg 
          width="100%" 
          height="600px" 
          viewBox={`0 0 ${geometry.viewBoxSize} ${geometry.viewBoxSize}`}
        >
          {/* Grupo rotacionado para centralizar visualmente se necessário */}
          <g>
            {renderFolds()}
            {renderSides()}
            
            {/* Texto informativo */}
            <text x={geometry.center} y={geometry.center} textAnchor="middle" fontSize="20">
              Ponto Central (Fuga)
            </text>
          </g>
        </svg>
      </div>
      
      <p style={{fontSize: '12px', color: '#666'}}>
        * Linhas Azuis: Corte/Dobra Solida. Linhas Vermelhas: Dobra Tracejada (Vale/Montanha).
      </p>
    </div>
  );
};


export default BellowsGenerator;