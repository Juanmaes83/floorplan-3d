/* BP-DP · NOMBRES VISIBLES EN INGLÉS DE LAS DOS ESCENAS DE DEMOSTRACIÓN (módulo ES).
 * Los paquetes guardan sus nombres en español. Al abrirlos en inglés se traduce una copia solo para mostrarla: la geometría,
 * los identificadores y la revisión no cambian. Los proyectos del usuario no pasan por aquí (los traduce FloorPlanDisplayName). */
const TXT = {
  'Vivienda sintética constructiva (demostración)': 'Synthetic construction home (demo)', 'Vivienda sintética constructiva BP-DP': 'Synthetic construction home BP-DP',
  'Escena sintética de demostración. No describe ninguna vivienda real.': 'Synthetic demo scene. It does not describe any real home.',
  'Vivienda de ejemplo de RUBIK (datos reales del editor)': 'RUBIK example home (real editor data)', 'Proyecto de ejemplo': 'Example project',
  'Planta baja': 'Ground floor', 'Planta primera': 'First floor', 'Salón-comedor': 'Living-dining room', 'Cocina': 'Kitchen', 'Estudio': 'Study',
  'Dormitorio principal': 'Main bedroom', 'Hormigón de cimentación': 'Foundation concrete', 'Hormigón armado': 'Reinforced concrete', 'Solera de planta baja': 'Ground slab',
  'Forjado sobre planta baja': 'Slab above ground floor', 'Cerramiento de fábrica revestido': 'Rendered masonry wall', 'Puerta de entrada': 'Entrance door', 'Puerta de madera': 'Timber door',
  'Ventanal del salón': 'Living room picture window', 'Carpintería de aluminio lacado': 'Lacquered aluminium frame', 'Corredera del estudio': 'Study sliding door',
  'Ventana lateral este': 'East side window', 'Ventana lateral oeste': 'West side window', 'Ventana de cocina': 'Kitchen window', 'Ventana del comedor': 'Dining room window',
  'Ventana del dormitorio principal': 'Main bedroom window', 'Ventana este alta': 'Upper east window', 'Ventana oeste alta': 'Upper west window', 'Ventana del baño': 'Bathroom window',
  'Tabique de placa': 'Plasterboard partition', 'Pavimento de madera': 'Timber flooring', 'Hastial oeste': 'West gable', 'Hastial este': 'East gable', 'Viga de cumbrera': 'Ridge beam',
  'Madera laminada (cubierta)': 'Glulam timber (roof)', 'Faldón norte (panel)': 'North roof slope (panel)', 'Faldón sur (panel)': 'South roof slope (panel)', 'Panel sándwich de cubierta': 'Roof sandwich panel',
  'Cobertura de teja norte': 'North tile covering', 'Cobertura de teja sur': 'South tile covering', 'Teja cerámica plana': 'Flat clay tile',
  'Baño en suite': 'Ensuite bathroom', 'Baño de invitados': 'Guest bathroom', 'Balcón-lavadero': 'Laundry balcony', 'Dormitorio juvenil': 'Teen bedroom', 'Dormitorio infantil': 'Children\'s bedroom', 'Comedor': 'Dining room', 'Pasillo': 'Hallway',
  'Salón': 'Living room', 'Balcón de estar': 'Living room balcony', 'Mirador del dormitorio principal': 'Main bedroom bay window', 'Mirador del dormitorio juvenil': 'Teen bedroom bay window',
  'Cama doble': 'Double bed', 'Mesilla': 'Bedside table', 'Armario': 'Wardrobe', 'Colchoneta para mirador': 'Bay window cushion', 'Ducha': 'Shower', 'Inodoro': 'Toilet', 'Mueble de baño': 'Vanity unit',
  'Cama individual': 'Single bed', 'Escritorio': 'Desk', 'Silla': 'Chair', 'Estantería': 'Bookcase', 'Zona de ducha': 'Shower area', 'Lavadora': 'Washing machine', 'Pila de lavar': 'Laundry sink',
  'Encimera': 'Worktop', 'Placa de gas': 'Gas hob', 'Fregadero': 'Kitchen sink', 'Frigorífico': 'Fridge', 'Mesa de comedor': 'Dining table', 'Silla de comedor': 'Dining chair', 'Aparador': 'Sideboard',
  'Alfombra': 'Rug', 'Mueble de TV': 'TV unit', 'Sofá de 3 plazas': '3-seat sofa', 'Mesa de centro': 'Coffee table', 'Butaca': 'Armchair', 'Zapatero': 'Shoe cabinet', 'Planta': 'Plant',
  'Mesa auxiliar': 'Side table', 'Sillón de descanso': 'Lounge chair' };
const LADO = { norte: 'North', sur: 'South', este: 'East', oeste: 'West' };
const REGLAS = [[/^Dormitorio (\d+)$/, 'Bedroom $1'], [/^Zapata aislada (Z\d+)$/, 'Pad footing $1'], [/^Viga de atado (VA\d+)$/, 'Tie beam $1'], [/^Pilar (P\d+)$/, 'Column $1'], [/^Viga (V\d+)$/, 'Beam $1'],
  [/^Tabique (P\d+)$/, 'Partition $1'], [/^Puerta interior (P\d+)$/, 'Interior door $1'], [/^Par de cubierta (\d+)$/, 'Rafter $1'], [/^Ventana del dormitorio (\d+)$/, 'Bedroom $1 window'], [/^Ventana norte (\d+)$/, 'North window $1'],
  [/^Pavimento$/, 'Flooring'], [/^triángulo de (.+)$/, 'triangle, $1'], [/^Cerramiento (norte|sur|este|oeste)$/, (_, l) => `${LADO[l]} envelope wall`]];
export function nombreEn(s) {
  if (typeof s !== 'string' || !s) return s; if (TXT[s]) return TXT[s];
  if (s.includes(' · ')) return s.split(' · ').map(nombreEn).join(' · ');
  for (const [re, en] of REGLAS) if (re.test(s)) return s.replace(re, en);
  return s;
}
const con = (o, ...ks) => { const r = { ...o }; for (const k of ks) if (typeof r[k] === 'string') r[k] = nombreEn(r[k]); return r; };
/** Copia del paquete con los nombres visibles en inglés. */
export function paqueteEn(pkg) {
  const P = con(pkg.project, 'name'); for (const k of ['levels', 'rooms', 'objects', 'walls', 'openings', 'materials']) if (Array.isArray(P[k])) P[k] = P[k].map(x => con(x, 'name'));
  const r = { ...con(pkg, 'label', 'notice'), project: P };
  if (pkg.displayNames) r.displayNames = Object.fromEntries(Object.entries(pkg.displayNames).map(([k, v]) => [k, nombreEn(v)]));
  if (pkg.components) r.components = Object.fromEntries(Object.entries(pkg.components).map(([k, c]) => [k, { ...con(c, 'name', 'dims'), ...(c.material?.name ? { material: con(c.material, 'name') } : {}) }]));
  return r;
}
