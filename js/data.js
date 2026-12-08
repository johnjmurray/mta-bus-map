      const sign = String(row.sign_code ?? '').trim().toUpperCase() === 'SI-584G'
        ? { ...row, sign_description: row.sign_notes }
        : row;
