  function signMarkerStyle(sign) {
    const code = signCode(sign);
    if (code.startsWith('SI')) return { fillColor: '#add8e6', color: '#000000', fillOpacity: 0.8, opacity: 0.8, weight: 2 };
    if (code.startsWith('SP')) return { fillColor: '#0000ff', color: '#ff0000', fillOpacity: 0.8, opacity: 0.8, weight: 2 };
    if (code.startsWith('PS')) return { fillColor: '#ffffff', color: '#ff0000', fillOpacity: 0.8, opacity: 0.8, weight: 2 };
    return { fillColor: '#697586', color: '#ffffff', fillOpacity: 0.8, opacity: 0.8, weight: 2 };
  }
