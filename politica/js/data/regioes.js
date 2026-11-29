/* Regiões eleitorais de cada país para o mapa: peso no eleitorado, inclinação política e posição no mapa em grade.
   inclinacao: −1 (mais à esquerda que a média nacional) .. +1 (mais à direita).
   EUA: 50 estados + DC com os delegados do Colégio Eleitoral (censo de 2020) e a margem de 2024.
   Brasil: 27 UFs com o peso no eleitorado e o 2º turno presidencial de 2022. Demais países: principais regiões. */
(function () {
  // EUA: [sigla, nome, delegados, margem R−D em 2024 (pontos), coluna, linha]
  var US = [
    ['AK', 'Alasca', 3, 13.1, 0, 0], ['ME', 'Maine', 4, -7.0, 10, 0], ['WI', 'Wisconsin', 10, 0.9, 5, 1], ['VT', 'Vermont', 3, -31.5, 9, 1], ['NH', 'New Hampshire', 4, -2.8, 10, 1],
    ['WA', 'Washington', 12, -18.2, 0, 2], ['ID', 'Idaho', 4, 36.5, 1, 2], ['MT', 'Montana', 4, 20.0, 2, 2], ['ND', 'Dakota do Norte', 3, 36.5, 3, 2], ['MN', 'Minnesota', 10, -4.2, 4, 2], ['IL', 'Illinois', 19, -10.9, 5, 2], ['MI', 'Michigan', 15, 1.4, 6, 2], ['NY', 'Nova York', 28, -12.6, 8, 2], ['MA', 'Massachusetts', 11, -25.2, 9, 2],
    ['OR', 'Oregon', 8, -14.3, 0, 3], ['NV', 'Nevada', 6, 3.1, 1, 3], ['WY', 'Wyoming', 3, 45.8, 2, 3], ['SD', 'Dakota do Sul', 3, 29.2, 3, 3], ['IA', 'Iowa', 6, 13.2, 4, 3], ['IN', 'Indiana', 11, 19.0, 5, 3], ['OH', 'Ohio', 17, 11.2, 6, 3], ['PA', 'Pensilvânia', 19, 1.7, 7, 3], ['NJ', 'Nova Jersey', 14, -5.9, 8, 3], ['CT', 'Connecticut', 7, -14.5, 9, 3], ['RI', 'Rhode Island', 4, -13.8, 10, 3],
    ['CA', 'Califórnia', 54, -20.2, 0, 4], ['UT', 'Utah', 6, 21.6, 1, 4], ['CO', 'Colorado', 10, -11.0, 2, 4], ['NE', 'Nebraska', 5, 20.4, 3, 4], ['MO', 'Missouri', 10, 18.4, 4, 4], ['KY', 'Kentucky', 8, 30.5, 5, 4], ['WV', 'Virgínia Ocidental', 4, 41.9, 6, 4], ['VA', 'Virgínia', 13, -5.8, 7, 4], ['MD', 'Maryland', 10, -28.5, 8, 4], ['DE', 'Delaware', 3, -14.7, 9, 4],
    ['AZ', 'Arizona', 11, 5.5, 1, 5], ['NM', 'Novo México', 5, -6.0, 2, 5], ['KS', 'Kansas', 6, 16.1, 3, 5], ['AR', 'Arkansas', 6, 30.6, 4, 5], ['TN', 'Tennessee', 11, 29.7, 5, 5], ['NC', 'Carolina do Norte', 16, 3.2, 6, 5], ['SC', 'Carolina do Sul', 9, 17.8, 7, 5], ['DC', 'Distrito de Colúmbia', 3, -83.0, 8, 5],
    ['OK', 'Oklahoma', 7, 34.3, 3, 6], ['LA', 'Luisiana', 8, 22.0, 4, 6], ['MS', 'Mississippi', 6, 22.9, 5, 6], ['AL', 'Alabama', 9, 30.5, 6, 6], ['GA', 'Geórgia', 16, 2.2, 7, 6],
    ['HI', 'Havaí', 4, -23.1, 0, 7], ['TX', 'Texas', 40, 13.7, 3, 7], ['FL', 'Flórida', 30, 13.1, 8, 7]
  ];
  var nacUS = 1.5;
  // Brasil: [sigla, nome, % do eleitorado, % de Lula no 2º turno de 2022, coluna, linha]
  var BR = [
    ['RR', 'Roraima', 0.25, 23.9, 2, 0], ['AP', 'Amapá', 0.4, 48.6, 3, 0],
    ['AM', 'Amazonas', 1.7, 51.1, 1, 1], ['PA', 'Pará', 3.9, 54.8, 2, 1], ['MA', 'Maranhão', 3.3, 71.1, 3, 1], ['CE', 'Ceará', 4.3, 70.0, 4, 1], ['RN', 'Rio Grande do Norte', 1.6, 65.1, 5, 1],
    ['AC', 'Acre', 0.4, 29.7, 0, 2], ['RO', 'Rondônia', 0.8, 29.3, 1, 2], ['TO', 'Tocantins', 0.7, 51.4, 2, 2], ['PI', 'Piauí', 1.6, 76.9, 3, 2], ['PE', 'Pernambuco', 4.6, 66.9, 4, 2], ['PB', 'Paraíba', 2.0, 66.6, 5, 2],
    ['MT', 'Mato Grosso', 1.6, 34.9, 1, 3], ['GO', 'Goiás', 3.3, 41.3, 2, 3], ['BA', 'Bahia', 7.2, 72.1, 3, 3], ['SE', 'Sergipe', 1.1, 67.2, 4, 3], ['AL', 'Alagoas', 1.5, 58.7, 5, 3],
    ['MS', 'Mato Grosso do Sul', 1.3, 40.5, 1, 4], ['DF', 'Distrito Federal', 1.4, 41.2, 2, 4], ['MG', 'Minas Gerais', 10.4, 50.2, 3, 4], ['ES', 'Espírito Santo', 1.9, 41.9, 4, 4],
    ['SP', 'São Paulo', 22.2, 44.8, 2, 5], ['RJ', 'Rio de Janeiro', 8.2, 43.5, 3, 5], ['PR', 'Paraná', 5.5, 37.6, 2, 6], ['SC', 'Santa Catarina', 3.6, 30.7, 2, 7], ['RS', 'Rio Grande do Sul', 5.5, 43.7, 2, 8]
  ];
  var nacBR = 50.9;
  // demais: [nome, peso, inclinação]
  var OUT = {
    pt: [['Lisboa', 22, -0.1], ['Porto', 18, -0.05], ['Braga', 8, 0.1], ['Setúbal', 8, -0.25], ['Aveiro', 7, 0.15], ['Coimbra', 4, 0], ['Faro', 4.5, 0.1], ['Leiria', 4.5, 0.15], ['Demais distritos e ilhas', 24, 0.05]],
    fr: [['Île-de-France', 18, -0.25], ['Auvergne-Rhône-Alpes', 12, 0], ['Occitanie', 9, 0.05], ['Hauts-de-France', 9, 0.2], ['Nouvelle-Aquitaine', 9, -0.02], ['Grand Est', 8, 0.15], ['Bretagne', 5, -0.2], ["Provence-Alpes-Côte d'Azur", 8, 0.25], ['Demais regiões e ultramar', 22, 0.05]],
    de: [['Renânia do Norte-Vestfália', 21, -0.05], ['Baviera', 16, 0.15], ['Baden-Württemberg', 13, 0.05], ['Baixa Saxônia', 10, -0.05], ['Hesse', 7.5, 0], ['Saxônia', 5, 0.3], ['Berlim', 4.4, -0.25], ['Hamburgo', 2.2, -0.25], ['Demais Länder', 21, 0.1]],
    es: [['Madri', 14, 0.15], ['Catalunha', 16, -0.35], ['Andaluzia', 18, 0.05], ['Comunidade Valenciana', 11, 0.1], ['Galiza', 6, 0.1], ['País Basco', 4.6, -0.4], ['Castela e Leão', 5, 0.2], ['Demais comunidades', 25.4, 0.05]],
    it: [['Lombardia', 17, 0.1], ['Lazio', 10, 0], ['Campânia', 9.5, -0.1], ['Sicília', 8, 0.05], ['Vêneto', 8, 0.25], ['Emília-Romanha', 7.5, -0.15], ['Piemonte', 7, 0.05], ['Toscana', 6, -0.2], ['Demais regiões', 27, 0]],
    uk: [['Londres', 13, -0.3], ['Midlands', 16, 0.1], ['Norte da Inglaterra', 22, 0], ['Escócia', 8, -0.2], ['País de Gales', 5, -0.1], ['Sudeste', 21, 0.2], ['Irlanda do Norte', 3, 0], ['Sudoeste e Leste', 12, 0.1]],
    ar: [['Buenos Aires (província)', 37, -0.15], ['CABA', 7, 0.2], ['Córdoba', 8.5, 0.3], ['Santa Fe', 8, 0.1], ['Mendoza', 4.4, 0.2], ['Tucumán', 3.6, -0.1], ['Salta', 3, 0], ['Demais províncias', 28.5, -0.05]],
    mx: [['Cidade do México', 7, -0.15], ['Estado de México', 13, -0.1], ['Jalisco', 6.5, 0.1], ['Nuevo León', 4.6, 0.25], ['Veracruz', 6, -0.1], ['Puebla', 5, -0.05], ['Guanajuato', 4.8, 0.3], ['Demais estados', 53, 0]]
  };
  PG.REGIOES = {
    us: US.map(function (x) { return { id: x[0], nome: x[1], peso: x[2], ev: x[2], incl: (x[3] - nacUS) / 100, col: x[4], lin: x[5] }; }),
    br: BR.map(function (x) { return { id: x[0], nome: x[1], peso: x[2], incl: 2 * (nacBR - x[3]) / 100, col: x[4], lin: x[5] }; })
  };
  for (var k in OUT) PG.REGIOES[k] = OUT[k].map(function (x, i) { return { id: k + i, nome: x[0], peso: x[1], incl: x[2] }; });
})();
