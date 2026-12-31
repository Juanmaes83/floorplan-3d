/* Inglés de «Verificar proyecto» y «Lista de materiales». Los núcleos (project-verify-core, material-list-core) y las
 * comprobaciones que reúnen redactan en español, también para el servidor MCP; aquí se traduce lo que se muestra.
 * Puro: recibe una frase de esos núcleos y devuelve su versión inglesa. Los nombres del usuario no se traducen y una
 * frase desconocida vuelve intacta. Lo vigila tests/project-documents-en.test.cjs. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.FloorPlanDocumentsEnglish = api;
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';
  // Piezas de un nombre generado: «Puerta 800 mm · Cocina / exterior», «Tabique · Salón / Baño», «Estancia 2».
  const NOUN = {Ventana: 'Window', Puerta: 'Door', Corredera: 'Sliding door', 'Hueco de paso': 'Passage', Hueco: 'Opening',
    'Muro exterior': 'Exterior wall', 'Muro de carga': 'Load-bearing wall', Tabique: 'Partition wall', Murete: 'Low wall', Muro: 'Wall',
    'El proyecto': 'The project', Proyecto: 'Project', Estancia: 'Room', Elemento: 'Item', Objeto: 'Object', Material: 'Material', exterior: 'outside', Exterior: 'Outside',
    'Sofá': 'Sofa', Mesa: 'Table', Cama: 'Bed', Aparador: 'Dresser', Mueble: 'Cabinet', Silla: 'Chair', Armario: 'Wardrobe', 'Lámpara de pie': 'Floor lamp',
    'Mesa auxiliar': 'Side table', 'Mueble de baño': 'Vanity', 'Columna de horno': 'Oven column'};
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
  const place = t => t === 'exterior' ? 'outside' : t.replace(/^Estancia( \d+)?$/, 'Room$1');
  function name(t) {
    let r;
    if (own(NOUN, t)) return NOUN[t];
    if ((r = t.match(/^(Estancia|Material) (\d+)$/))) return `${NOUN[r[1]]} ${r[2]}`;
    if ((r = t.match(/^(Ventana|Puerta|Corredera|Hueco de paso|Hueco) (\d+(?:[.,]\d+)?) mm(?: · (.+))?$/))) return `${NOUN[r[1]]} ${r[2]} mm${r[3] ? ' · ' + r[3].split(' / ').map(place).join(' / ') : ''}`;
    if ((r = t.match(/^(Muro exterior|Muro de carga|Tabique|Murete|Muro) · (.*)$/))) return `${NOUN[r[1]]} · ${r[2].split(' / ').map(place).join(' / ')}`;
    if ((r = t.match(/^(.+) \(genérico\)$/))) return `${name(r[1])} (generic)`;
    return t;
  }
  const q = t => `«${name(t)}»`, names = t => t.split(', ').map(name).join(', '), n1 = v => v.replace(',', '.');

  const EXACT = {
    // Títulos de los hallazgos
    'El proyecto no pasa el validador estricto': 'The project does not pass the strict validator',
    'Estancia sin acceso': 'Room without access', 'Sin puerta de entrada': 'No entrance door',
    'Puerta que no llega a abrir': 'Door that cannot open', 'Puerta que roza al abrir': 'Door that hits something when opening',
    'Muebles que se solapan': 'Overlapping furniture', 'Muebles demasiado juntos': 'Furniture too close together',
    'Geometría pendiente de revisar': 'Geometry pending review', 'Contorno de estancia lejos de los muros': 'Room outline away from the walls',
    'Objeto fuera de su estancia o dentro de un muro': 'Object outside its room or inside a wall',
    'Escala no confirmada: medidas orientativas': 'Scale not confirmed: indicative dimensions',
    'Puerta más estrecha que la referencia orientativa': 'Door narrower than the indicative reference',
    'Paso más bajo que la referencia orientativa': 'Passage lower than the indicative reference',
    'Dormitorio por debajo de la referencia orientativa de superficie': 'Bedroom below the indicative area reference',
    'Escalera más estrecha que la referencia orientativa': 'Stair narrower than the indicative reference',
    'Material declarado sin uso': 'Declared material not used', 'Material repetido con otro nombre': 'Material repeated under another name',
    'Vínculo de catálogo sin objeto': 'Catalogue link without an object', 'Referencia de material en un sitio sin medir': 'Material reference in an unmeasured place',
    'Elemento sin estancia clara': 'Item without a clear room', setback: 'Setback to the plot boundary', escalera: 'Furniture on a stair',
    // Comprobaciones
    'Contrato del proyecto': 'Project contract', 'Coherencia del dibujo (W1–W4)': 'Drawing consistency (W1–W4)', 'Acceso a cada estancia': 'Access to every room',
    'Referencias orientativas de plan': 'Indicative plan references', 'Distribución: solapes, holguras y puertas': 'Layout: overlaps, clearances and doors',
    'Materiales y productos': 'Materials and products', 'Diagnóstico del servidor MCP': 'MCP server diagnosis',
    // Veredicto
    'Bloqueado: el proyecto no es válido y no se ha comprobado nada más.': 'Blocked: the project is not valid and nothing else was checked.',
    'Sin avisos en lo comprobado, pero hay comprobaciones incompletas o sin ejecutar.': 'No warnings in what was checked, but some checks are incomplete or were not run.',
    'Sin avisos en lo comprobado.': 'No warnings in what was checked.',
    'No es una comprobación normativa ni estructural: reúne lo que RUBIK sabe medir y dice lo que no.': 'This is not a regulatory or structural check: it gathers what RUBIK can measure and says what it cannot.',
    // Hallazgos
    'Ninguna puerta ni paso da al exterior: no hay por dónde entrar.': 'No door or passage leads outside: there is no way in.',
    'El edificio queda más cerca del lindero que la referencia indicada, o fuera de la parcela.': 'The building is closer to the boundary than the given reference, or outside the plot.',
    'Geometría pendiente de revisión humana.': 'Geometry pending human review.',
    'Origen experimental sugerido; revisión humana registrada, sin garantía de exactitud.': 'Suggested experimental origin; human review recorded, accuracy not guaranteed.',
    'Revisa el contorno: algún tramo queda a más de grosor/2 + 20 mm de un muro.': 'Review the outline: some stretch is further than thickness/2 + 20 mm from a wall.',
    'El objeto queda fuera de su estancia asignada.': 'The object is outside its assigned room.',
    'El objeto se solapa con un muro; revisa su posición.': 'The object overlaps a wall; review its position.',
    'Medidas orientativas: escala pendiente o no confirmada.': 'Indicative dimensions: scale pending or not confirmed.',
    // No comprobado
    'Otros errores del contrato': 'Other contract errors', 'El validador informa solo del primero: corrígelo y vuelve a verificar.': 'The validator reports only the first one: fix it and check again.',
    'El proyecto no pasa el validador: corrígelo y vuelve a verificar.': 'The project does not pass the validator: fix it and check again.',
    'Anchos de paso, rodeos y privacidad': 'Passage widths, detours and privacy',
    'Se miden en «Comprobar el plano». Aquí solo se comprueba que se puede llegar a cada estancia.': 'They are measured in «Check the plan». Here we only check that every room can be reached.',
    'Altura libre de las estancias': 'Clear height of the rooms', 'Anchura de puertas': 'Door widths', 'Altura de pasos': 'Passage heights', 'Superficie de dormitorios': 'Bedroom areas',
    'Altura libre de escaleras': 'Stair headroom', 'Anchura de escaleras': 'Stair widths', 'Retranqueo a la parcela': 'Setback to the plot', Normativa: 'Regulations',
    'No se ha indicado la distancia de referencia.': 'The reference distance was not given.', 'Falta la parcela o la posición del edificio en ella.': 'The plot, or the position of the building on it, is missing.',
    'Las referencias (puertas 700/900 mm, pasos 2100 mm, dormitorio 9 m²) son orientativas: no sustituyen la normativa aplicable.': 'The references (doors 700/900 mm, passages 2100 mm, bedroom 9 m²) are indicative: they do not replace the applicable regulations.',
    'Solapes entre muebles': 'Overlaps between furniture', 'Holgura entre muebles': 'Clearance between furniture', 'Barrido de puertas': 'Door swings', 'Incompleto.': 'Incomplete.',
    'Fuera del alcance de la revisión': 'Outside the scope of the review', 'Medición del peto': 'Parapet measurement',
    'La longitud del peto depende de la cubierta, que no se calcula aquí.': 'The parapet length depends on the roof, which is not calculated here.',
    'No se evalúa altura ni elevación: solo huellas en planta.': 'Height and elevation are not evaluated: only footprints in plan.',
    'La holgura se mide entre muebles, no entre un mueble y un muro (W3 ya avisa de solapes con muros).': 'Clearance is measured between furniture, not between furniture and a wall (W3 already warns about overlaps with walls).',
    'No calcula recorridos de paso completos, giros ni entrega de muebles.': 'It does not calculate full circulation routes, turning space or furniture delivery.',
    'No comprueba normativa ni accesibilidad; el umbral lo fija la persona.': 'It does not check regulations or accessibility; the threshold is set by the person.',
    'Usa el tamaño guardado del objeto, no la malla 3D del modelo.': 'It uses the stored size of the object, not the 3D mesh of the model.',
    'Solo se ejecuta en Node, con el servidor MCP; en el navegador no está disponible.': 'It only runs in Node, with the MCP server; it is not available in the browser.',
    'Posición, tamaño o giro no válidos.': 'Invalid position, size or rotation.',
    'La puerta no tiene registrados bisagra y sentido de apertura (swing); no se puede calcular su barrido.': 'The door has no recorded hinge and opening direction (swing); its sweep cannot be calculated.',
    'No se pudo derivar la geometría de la puerta.': 'The geometry of the door could not be derived.',
    // Revisión de distribución (método y límites, en el panel de «Plano propio»)
    'Huella orientada en planta (rectángulo girado) y ejes separadores, en mm': 'Oriented footprint in plan (rotated rectangle) and separating axes, in mm',
    'Huella orientada en planta (rectángulo girado) y ejes separadores, en mm; distancia mínima exacta entre huellas': 'Oriented footprint in plan (rotated rectangle) and separating axes, in mm; exact minimum distance between footprints',
    'Aviso BW5 del edificio: huella girada del mueble frente a la del hueco, penetración por ejes separadores': 'Building warning BW5: rotated footprint of the furniture against that of the void, penetration by separating axes',
    'Aviso BW5 del edificio: huella girada del mueble frente a la de la escalera, penetración por ejes separadores': 'Building warning BW5: rotated footprint of the furniture against that of the stairs, penetration by separating axes',
    'Barrido de la hoja como cuarto de círculo de radio igual al ancho del hueco, con la bisagra y el sentido guardados (igual que el plano 2D)': 'Leaf sweep as a quarter circle with a radius equal to the opening width, using the stored hinge and direction (as in the 2D plan)',
    'Huellas en planta; no evalúa altura, por lo que un solape puede ser intencionado (por ejemplo, una silla bajo la mesa).': 'Footprints in plan; height is not assessed, so an overlap may be intended (for example, a chair under the table).',
    'Distancia en planta entre huellas; no garantiza un paso utilizable ni cumplimiento normativo.': 'Distance in plan between footprints; it does not guarantee a usable passage or compliance with regulations.',
    'Coherencia del dibujo en planta; no evalúa altura libre, paso ni normativa.': 'Consistency of the plan drawing; it does not assess headroom, passage or regulations.',
    'Hoja de grosor nulo y apertura completa de 90°; no evalúa altura, tiradores ni el lado opuesto.': 'Leaf without thickness and full 90° opening; it does not assess height, handles or the opposite side.',
    'La separación más corta atraviesa un muro; no es un hueco libre entre muebles.': 'The shortest gap goes through a wall; it is not a free gap between pieces of furniture.',
    // Lista de materiales
    Suelo: 'Floor', Pared: 'Wall', Paredes: 'Walls', 'Rodapié': 'Skirting board', 'Fachada (cara exterior)': 'Façade (outer face)', Fachada: 'Façade', 'Peto de cubierta': 'Roof parapet', Peto: 'Parapet',
    'Sin estancia': 'No room', 'Otras referencias': 'Other references', 'Material no declarado en el proyecto': 'Material not declared in the project',
    'Acabado predeterminado (sin material asignado)': 'Default finish (no material assigned)', 'obra nueva': 'new construction',
    'muro dentro de la estancia: cuenta sus caras enteras': 'wall inside the room: its whole faces are counted',
    'medición no disponible: la longitud del peto depende de la cubierta, que esta lista no calcula': 'measurement not available: the parapet length depends on the roof, which this list does not calculate',
    'Modelo 3D validado': 'Validated 3D model', 'Volumen genérico con sus medidas': 'Generic volume with its dimensions', 'sin producto de catálogo': 'no catalogue product',
    Partida: 'Item', 'Material o producto': 'Material or product', Referencia: 'Reference', Cantidad: 'Quantity', Unidad: 'Unit', Estado: 'Status', Notas: 'Notes',
    Estimada: 'Estimated', Medida: 'Measured', 'No disponible': 'Not available', 'Carpintería': 'Joinery', Mobiliario: 'Furniture', ud: 'pc', 'Del proyecto': 'From the project',
    'dentro de la estancia': 'inside the room', 'da al exterior': 'faces outside'
  };
  const MISSING = {'Falta el techo declarado': 'Declared ceiling missing', 'Falta la anchura': 'Width missing', 'Falta la altura': 'Height missing', 'Falta el contorno': 'Outline missing',
    'Falta el perfil de lo que hay encima': 'Profile of what is above missing', 'Sin dato': 'No data'};
  // Avisos de distribución: frases que se encadenan en un mismo motivo.
  const CHAIN = [
    [/^Indica una holgura mínima en milímetros para revisar separaciones; no hay valor predeterminado\.\s*/, () => 'Enter a minimum clearance in millimetres to review separations; there is no default value. '],
    [/^No hay puertas abatibles activas\.\s*/, () => 'There are no active hinged doors. '],
    [/^Algunas puertas no tienen bisagra y sentido registrados\.\s*/, () => 'Some doors have no recorded hinge and direction. '],
    [/^Ninguna puerta tiene bisagra y sentido registrados\.\s*/, () => 'No door has a recorded hinge and direction. '],
    [/^Revisión incompleta[.:]\s*/, () => 'Incomplete review. '], [/^Además,\s*/, () => ''],
    [/^(\d+) objeto\(s\) sin geometría válida no se han podido revisar\.\s*/, r => `${r[1]} object(s) without valid geometry could not be reviewed. `]];
  function chain(t) { let out = '', rest = t; while (rest) { const hit = CHAIN.map(([re, f]) => [rest.match(re), f]).find(([m]) => m); if (!hit) return null; out += hit[1](hit[0]); rest = rest.slice(hit[0][0].length); } return out.trim(); }

  const RULES = [
    [/^Con avisos: (\d+) avisos?(?: \((?:(\d+) )?impiden? usar la vivienda\))? y (\d+) notas?\.$/, r => `With warnings: ${r[1]} ${r[1] === '1' ? 'warning' : 'warnings'}${/usar la vivienda/.test(r[0]) ? ` (${r[2] || 'it'} ${!r[2] || r[2] === '1' ? 'prevents' : 'prevent'} using the home)` : ''} and ${r[3]} ${r[3] === '1' ? 'note' : 'notes'}.`],
    [/^(\d+) hallazgos(?: en (\d+) elementos)?\.$/, r => `${r[1]} findings${r[2] ? ` in ${r[2]} ${r[2] === '1' ? 'item' : 'items'}` : ''}.`],
    [/^El validador estricto rechaza el proyecto: ([\s\S]*)$/, r => `The strict validator rejects the project: ${r[1]}`],
    [/^La comprobación falló: ([\s\S]*)$/, r => `The check failed: ${r[1]}`],
    [/^No se llega a «(.*)» desde la entrada por ninguna puerta, paso ni tramo abierto\.$/, r => `${q(r[1])} cannot be reached from the entrance through any door, passage or open stretch.`],
    [/^(.*): ([\d.,]+) (\S+), por debajo de la referencia orientativa de ([\d.,]+) (\S+)\.$/, r => `${name(r[1])}: ${n1(r[2])} ${r[3]}, below the indicative reference of ${n1(r[4])} ${r[5]}.`],
    [/^(Falta el techo declarado|Falta la anchura|Falta la altura|Falta el contorno|Falta el perfil de lo que hay encima|Sin dato) en (\d+) elementos?: (.*)\.$/, r => `${MISSING[r[1]]} in ${r[2]} ${r[2] === '1' ? 'item' : 'items'}: ${names(r[3])}.`],
    [/^Las huellas de «(.*)» y «(.*)» se solapan ([\d.]+) mm en planta\.$/, r => `The footprints of ${q(r[1])} and ${q(r[2])} overlap by ${r[3]} mm in plan.`],
    [/^«(.*)» y «(.*)» están en contacto en planta \(0 mm\), menos que la holgura indicada \(([\d.]+) mm\)\.$/, r => `${q(r[1])} and ${q(r[2])} touch in plan (0 mm), less than the given clearance (${r[3]} mm).`],
    [/^«(.*)» y «(.*)» quedan a ([\d.]+) mm en planta, menos que la holgura indicada \(([\d.]+) mm\)\.$/, r => `${q(r[1])} and ${q(r[2])} are ${r[3]} mm apart in plan, less than the given clearance (${r[4]} mm).`],
    [/^La hoja de la puerta de (\d+) mm alcanza «(.*)» al abrir unos (\d+)° de 90°\.$/, r => `The leaf of the ${r[1]} mm door hits ${q(r[2])} when opened about ${r[3]}° of 90°.`],
    [/^«(.*)» es un revestimiento de suelo en el modelo 3D genérico de Rubik\.$/, r => `${q(r[1])} is a floor covering in the generic RUBIK 3D model.`],
    [/^«(.*)» se dibuja colgado en pared a 2,2 m en el modelo 3D genérico de Rubik\.$/, r => `${q(r[1])} is drawn wall-mounted at 2.2 m in the generic RUBIK 3D model.`],
    [/^«(.*)» se dibuja encastrado a la altura de la encimera «(.*)»\.$/, r => `${q(r[1])} is drawn built in at the height of the worktop ${q(r[2])}.`],
    [/^«(.*)» está declarado y nada lo usa\.$/, r => `${q(r[1])} is declared and nothing uses it.`],
    [/^«(.*)» es igual que «(.*)»\.$/, r => `${r[1].split('», «').map(q).join(', ')} ${r[1].includes('», «') ? 'are' : 'is'} the same as ${q(r[2])}.`],
    [/^El vínculo de catálogo (.*?) ?apunta a un objeto que ya no existe\.$/, r => `The catalogue link ${r[1] ? r[1] + ' ' : ''}points to an object that no longer exists.`],
    [/^«(.*)» se usa en (.*), un sitio que la lista no sabe medir\.$/, r => `${q(r[1])} is used in ${r[2]}, a place the list cannot measure.`],
    [/^descontados ([\d.,]+) m de puertas y pasos$/, r => `${n1(r[1])} m of doors and passages deducted`],
    [/^el mismo material va en la otra cara \((.*)\)$/, r => `the same material is on the other face (${r[1].split(', ').map(place).join(', ')})`],
    [/^compartido con (.*)$/, r => `shared with ${place(r[1])}`],
    [/^(Ventana|Puerta|Corredera|Hueco de paso) (\d+×\d+) mm$/, r => `${NOUN[r[1]]} ${r[2]} mm`]
  ];
  function text(value) {
    if (typeof value !== 'string' || !value) return value;
    const hit = own(EXACT, value); if (hit) return hit;
    for (const [re, f] of RULES) { const r = value.match(re); if (r) return f(r); }
    const linked = chain(value); if (linked) return linked;
    // «Elemento: motivo» (puertas sin bisagra, huecos sin medida)
    const at = value.lastIndexOf(': '); if (at > 0) { const why = own(EXACT, value.slice(at + 2)); if (why) return `${name(value.slice(0, at))}: ${why}`; }
    return name(value);
  }
  return Object.freeze({text, name});
});
