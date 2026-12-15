/* SCULPT AL-01 · Contrato común de hallazgos y perfiles de revisión del plano.
   Criterios, umbrales por defecto y textos de causa y corrección adaptados de ArchLang
   (src/lint/ruleset.ts, src/error-catalog*.ts, docs/error-codes.md),
   ChanMeng666/archlang@9cf98d7a9e67a88f0b4782599f721c44981533e3 (MIT, © 2026 Chan Meng).
   Licencia: docs/licenses/archlang-MIT.txt. Anexo: docs/product/sculpt-archlang-2026-12-15.md.
   Puro: no lee ni escribe el proyecto; solo describe hallazgos. Todo es orientativo, nunca de cumplimiento. */
(function (root) {
  'use strict';

  const DONOR = Object.freeze({
    donor: 'ArchLang', author: 'Chan Meng', license: 'MIT', repo: 'ChanMeng666/archlang',
    commit: '9cf98d7a9e67a88f0b4782599f721c44981533e3'
  });

  // Grado de la fuente de un umbral: 'V' texto oficial leído; 'S' fuente secundaria; 'M' fuente divulgativa (prensa de
  // consumo, no norma); null sin norma citada. El grado es el que da ArchLang al citar la fuente.
  const ref = (value, unit, source, grade = null) => Object.freeze({ value, unit, source, grade });
  const NO_NORM = 'Valor por defecto de ArchLang; sin norma citada';

  // Perfil por defecto: los umbrales de RUBIK que ya existían se conservan tal cual (AL-01 no cambia
  // comportamiento) y los nuevos son los valores por defecto de ArchLang, con su fuente cuando la tienen.
  const PROFILES = Object.freeze({
    'rubik-predeterminado': Object.freeze({
      id: 'rubik-predeterminado',
      label: { es: 'Predeterminado de RUBIK', en: 'RUBIK default', zh: 'RUBIK 默认' },
      thresholds: Object.freeze({
        minDoorWidthMm: ref(700, 'mm', 'Pauta interna de RUBIK, igual al valor por defecto de ArchLang; sin norma citada'),
        entranceDoorWidthMm: ref(900, 'mm', 'Pauta interna de RUBIK; sin norma citada'),
        doorwayLandingMm: ref(300, 'mm', NO_NORM),
        doorwayWidthMm: ref(1200, 'mm', 'ArchLang PS2.11e: anchura de un paso juzgado como puerta'),
        swingClearanceMm: ref(0, 'mm', NO_NORM),
        maxHingedLeafMm: ref(1219, 'mm', 'International Building Code 2018, 1010.1.1 (48 in), citado por ArchLang', 'S'),
        exitApproachMm: ref(914, 'mm', 'International Residential Code R311.3 (36 in), citado por ArchLang', 'S'),
        pocketRunClearanceMm: ref(50, 'mm', NO_NORM),
        pocketRunRatio: ref(0.05, 'ratio', NO_NORM),
        minCornerNibRatio: ref(1, 'ratio', 'ArchLang ADR 0018: el machón no baja del espesor del muro'),
        minJunctionNibMm: ref(100, 'mm', NO_NORM),
        junctionNibThicknessRatio: ref(0.5, 'ratio', NO_NORM),
        minMullionMm: ref(100, 'mm', NO_NORM),
        // SCULPT AL-03 · Mobiliario y holguras (ArchLang src/lint/ruleset.ts y src/lint/rules/clearances.ts).
        fixtureWallTolMm: ref(300, 'mm', 'ArchLang (FIXTURE_WALL_TOL_MM): un lado se apoya en un muro a menos de esta distancia de su eje; sin norma citada'),
        roomContainmentSlackMm: ref(100, 'mm', 'ArchLang (ROOM_CONTAINMENT_SLACK_MM): franja del muro que puede pisar un mueble; sin norma citada'),
        wcSideClearanceMm: ref(400, 'mm', 'Approved Document M, vol. 1 (2015), M4(2) diagrama 2.5: eje del inodoro a 400–500 mm del lateral; se toma el extremo bajo. Citado por ArchLang', 'V'),
        wcAccessibleSideWallMaxMm: ref(500, 'mm', 'Approved Document M, vol. 1 (2015), M4(2) diagrama 2.5 y M4(3) diagramas 3.11 y 3.16; ADA 2010, 604.2 como fuente secundaria. Citado por ArchLang', 'V'),
        hobLandingMm: ref(305, 'mm', 'NKBA Kitchen Planning Guidelines, pauta 17 (12 in a un lado de la placa). Citado por ArchLang', 'V'),
        hobLandingLongMm: ref(381, 'mm', 'NKBA Kitchen Planning Guidelines, pauta 17 (15 in al otro lado). Citado por ArchLang', 'V'),
        bedMinLengthMm: ref(1900, 'mm', 'Which? (Reino Unido), guía de tamaños de colchón, 8 de mayo de 2026: largo de la cama individual pequeña. Citado por ArchLang', 'M'),
        bedMinWidthMm: ref(750, 'mm', 'Which? (Reino Unido), guía de tamaños de colchón, 8 de mayo de 2026: ancho de la cama individual pequeña. Citado por ArchLang', 'M'),
        seatTableReachMm: ref(600, 'mm', 'ArchLang (seatTableReachMm): una silla a esta distancia de una mesa o escritorio se usa en ella; convención, sin norma citada'),
        // SCULPT AL-04 · Estancias y cerramiento (ArchLang src/lint/ruleset.ts y src/lint/rules/per-room.ts).
        minRoomAreaM2: ref(4, 'm²', 'ArchLang (minRoomAreaM2): superficie por debajo de la cual una estancia es inverosímil; sin norma citada'),
        minWcAreaM2: ref(1.1, 'm²', 'ArchLang (minRoomAreaByUseM2.wc): suelo mínimo de un aseo; sin norma citada'),
        minBathAreaM2: ref(2, 'm²', 'ArchLang (minRoomAreaByUseM2.bath): suelo mínimo de un baño; sin norma citada'),
        roomShortSideByUseMm: ref(Object.freeze({}), 'mm', 'ArchLang (minRoomShortSideByUseMm): tabla vacía por defecto; la regla no avisa hasta que un perfil la llene'),
        roomEdgeTolMm: ref(200, 'mm', 'ArchLang (tolMm): distancia a la que un muro o un hueco se cuenta en el borde de una estancia; sin norma citada'),
        maxUnenclosedMm: ref(300, 'mm', NO_NORM),
        maxBoundaryGapMm: ref(900, 'mm', NO_NORM),
        minFaceCoverRatio: ref(0.95, 'ratio', NO_NORM),
        minUnassignedM2: ref(0.5, 'm²', NO_NORM),
        minStandableMm: ref(600, 'mm', 'ArchLang (minStandableMm): círculo en el que cabe una persona de pie; sin norma citada'),
        minOutsideShellM2: ref(0.1, 'm²', NO_NORM),
        wallGapMm: ref(100, 'mm', 'ArchLang (wallGapMm): rendija entre dos muros que iban a encontrarse; nunca más de 500 mm; sin norma citada'),
        carBayWidthMm: ref(2700, 'mm', 'ArchLang (CAR_BAY_WIDTH_MM): ancho libre para aparcar un coche y abrir sus puertas; práctica común, sin norma citada'),
        // SCULPT AL-05 · Circulación, accesos y privacidad (ArchLang src/lint/ruleset.ts y src/analyze/circulation.ts).
        minClearAreaM2: ref(1, 'm²', 'ArchLang (minClearAreaM2): suelo libre que debe alcanzarse desde la puerta de una estancia amueblada, lo justo para estar de pie y girarse; sin norma citada'),
        minPathClearWidthMm: ref(700, 'mm', 'ArchLang (minPathClearWidthMm): paso libre de una puerta corriente, igual que el ancho mínimo de puerta; el perfil de accesibilidad del donante lo sube a 900; sin norma citada'),
        maxDetourRatio: ref(3, 'ratio', 'ArchLang (maxDetourRatio): recorrido a pie frente a la línea recta desde la entrada; un baño apartado tras un pasillo ronda 2,5–2,7; sin norma citada'),
        doorClearAllowanceMm: ref(60, 'mm', 'ArchLang (DEFAULT_CLEAR_ALLOWANCE_MM): lo que la hoja y el marco restan al ancho de una puerta batiente; sin norma citada')
      })
    })
  });
  const DEFAULT_PROFILE = 'rubik-predeterminado';

  function profileOf(id) {
    const profile = PROFILES[id || DEFAULT_PROFILE];
    if (!profile) throw Error('Perfil de revisión desconocido: ' + id);
    return profile;
  }
  const threshold = (profile, key) => {
    const r = profileOf(profile).thresholds[key];
    if (!r) throw Error('Umbral desconocido: ' + key);
    return r;
  };

  // Catálogo: título, causa y corrección por código, traducidos de la documentación del donante.
  const t = (es, en, zh) => Object.freeze({ es, en, zh });
  const CATALOG = Object.freeze({
    W_DOOR_CLEARANCE: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Puerta estrecha', 'Narrow door', '门过窄'),
      cause: t('La puerta es más estrecha que el paso libre mínimo del perfil.', 'The door is narrower than the profile minimum clear width.', '门宽小于该配置的最小净宽。'),
      fix: t('Ensanchar la puerta hasta el mínimo del perfil.', 'Widen the door to the profile minimum.', '将门加宽至最小值。') },
    W_SWING_OBSTRUCTED: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Barridos de puertas que se cruzan', 'Door swings that clash', '门扇开启范围冲突'),
      cause: t('Las hojas de dos puertas chocan al abrir.', 'Two door leaves collide when they open.', '两扇门开启时相互碰撞。'),
      fix: t('Cambiar la bisagra o el sentido de una de las puertas, o separarlas.', 'Flip the hinge or swing of one door, or move them apart.', '改变其中一扇门的铰链或开启方向，或将其分开。') },
    W_DOORWAY_BLOCKED: { family: 'openings', file: 'src/lint/rules/doorway.ts',
      title: t('Paso ocupado', 'Blocked doorway', '门口被占用'),
      cause: t('Un mueble ocupa el rellano de paso a un lado u otro del hueco: no se puede cruzar aunque la puerta esté abierta.', 'A piece of furniture stands in the walk-through landing on one side of the opening: it cannot be crossed even with the door open.', '家具占据了洞口两侧的通行区域，即使门开着也无法通过。'),
      fix: t('Apartar el mueble del rellano o mover el hueco.', 'Move the piece out of the landing, or move the opening.', '将家具移出通行区域，或移动洞口。') },
    W_DOOR_NEAR_CORNER: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Puerta pegada a la esquina', 'Door tight to a corner', '门过于靠近墙角'),
      cause: t('Entre la jamba y la esquina queda menos muro que su espesor: el machón deja de leerse como muro.', 'The jamb leaves less wall to the corner than the wall is thick: the nib stops reading as wall.', '门框到墙角的墙段小于墙厚。'),
      fix: t('Alejar la puerta de la esquina hasta dejar al menos el espesor del muro.', 'Move the door away from the corner to leave at least the wall thickness.', '将门移离墙角，至少留出墙厚。') },
    W_LEAF_ACROSS_DOORWAY: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Hoja abierta delante de otra puerta', 'Open leaf across another doorway', '门扇开启后挡住另一门口'),
      cause: t('Al abrirse del todo, la hoja queda atravesada en el rellano de otra puerta.', 'Fully open, the leaf parks across another doorway\'s landing.', '门完全打开后挡在另一扇门的通行区域。'),
      fix: t('Cambiar la bisagra o el sentido de la puerta, o separar los huecos.', 'Flip the hinge or swing, or move the openings apart.', '改变铰链或开启方向，或分开两个洞口。') },
    W_LEAF_TOO_WIDE: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Hoja demasiado ancha', 'Leaf too wide', '门扇过宽'),
      cause: t('Una hoja batiente es más ancha de lo que se fabrica y se cuelga.', 'A swinging leaf is wider than a door is made to hang and swing.', '平开门扇宽度超过常规制作尺寸。'),
      fix: t('Hacerla de dos hojas, corredera o plegable, o estrecharla.', 'Make it a pair of leaves, sliding or folding, or narrow it.', '改为双扇、推拉或折叠门，或减小宽度。') },
    W_POCKET_RUN: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Corredera sin muro donde correr', 'Sliding door with no wall to slide along', '推拉门无可滑动的墙段'),
      cause: t('La hoja corredera no tiene a ningún lado un tramo de muro libre de su anchura más la holgura.', 'The sliding panel has no free stretch of wall beside it as long as its width plus the allowance.', '推拉门两侧都没有足够长的空墙段。'),
      fix: t('Mover la puerta hacia un tramo libre o liberar el muro contiguo.', 'Move the door toward a free stretch, or clear the wall beside it.', '将门移向空墙段，或清空旁边的墙。') },
    W_EXIT_APPROACH_BLOCKED: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Salida exterior con muebles delante', 'Exterior exit with furniture in front', '外门内侧有家具阻挡'),
      cause: t('Un mueble ocupa el espacio libre interior que necesita la puerta de entrada.', 'A piece stands in the clear floor inside the entrance door.', '家具占据了入户门内侧所需的净空。'),
      fix: t('Apartar el mueble de la zona libre de la entrada.', 'Move the piece out of the entrance clear floor.', '将家具移出入口净空区域。') },
    W_CONNECTOR_AMBIGUOUS: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Hueco que no une dos estancias', 'Opening that does not join two rooms', '洞口未连接两个房间'),
      cause: t('La puerta o el paso no une limpiamente dos estancias: da a la misma estancia por ambos lados o a varias a la vez.', 'The door or opening does not join two rooms cleanly: the same room on both sides, or several at once.', '门或洞口两侧为同一房间，或同时通向多个房间。'),
      fix: t('Revisar los contornos de las estancias junto al hueco o mover el hueco.', 'Check the room outlines next to the opening, or move it.', '检查洞口旁的房间轮廓，或移动洞口。') },
    W_OPENING_AT_JUNCTION: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Hueco contra un encuentro de muros', 'Opening at a wall junction', '洞口位于墙体交接处'),
      cause: t('El hueco invade el encuentro con otro muro o deja junto a la jamba un machón demasiado corto.', 'The opening runs into another wall, or leaves too short a nib beside a jamb.', '洞口侵入墙体交接处，或门框旁墙段过短。'),
      fix: t('Desplazar el hueco hasta dejar el machón mínimo.', 'Shift the opening to leave the minimum nib.', '移动洞口，留出最小墙段。') },
    W_OPENING_LONGER_THAN_WALL: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Hueco más largo que el muro', 'Opening longer than its wall', '洞口长于墙体'),
      cause: t('El hueco es más ancho que el muro que lo aloja.', 'The opening is wider than its host wall.', '洞口宽度大于所在墙体。'),
      fix: t('Estrechar el hueco o alargar el muro.', 'Narrow the opening or lengthen the wall.', '减小洞口宽度或加长墙体。') },
    W_OPENING_OVERLAP: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Huecos superpuestos', 'Overlapping openings', '洞口重叠'),
      cause: t('Dos huecos del mismo muro se solapan o dejan entre ellos un machón más fino que un parteluz.', 'Two openings on one wall overlap or leave a pier thinner than a mullion.', '同一墙上两个洞口重叠，或间隔小于窗间柱。'),
      fix: t('Separar los huecos o unirlos en uno solo.', 'Separate the openings or merge them into one.', '分开两个洞口或合并为一个。') },
    W_OPENING_PAST_WALL_END: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Hueco más allá del final del muro', 'Opening past the wall end', '洞口超出墙端'),
      cause: t('El hueco sobrepasa el extremo libre de su muro.', 'The opening runs past the free end of its wall.', '洞口超出墙体的自由端。'),
      fix: t('Desplazar el hueco dentro del muro.', 'Shift the opening back onto the wall.', '将洞口移回墙内。') },
    W_WET_ROOM_DOOR: { family: 'openings', file: 'src/lint/rules/privacy.ts',
      title: t('Puerta de baño o aseo', 'Bathroom or WC door', '卫生间门'),
      cause: t('El baño o aseo no puede cerrarse, abre directamente a la cocina o al comedor, o hace de paso entre dos estancias.', 'The bathroom or WC cannot be closed, opens straight onto the kitchen or dining room, or is a passage between two rooms.', '卫生间无法关闭、直接通向厨房或餐厅，或成为两房间之间的通道。'),
      fix: t('Darle una puerta propia, abrirla a un distribuidor o cerrar uno de sus accesos.', 'Give it its own door, open it onto a hall, or close one of its doors.', '设置独立门，开向过道，或关闭其中一个入口。') },
    // SCULPT AL-03 · Mobiliario y holguras.
    W_FIXTURE_FLOATING: { family: 'furniture', file: 'src/lint/rules/furniture.ts',
      title: t('Pieza de pared en medio de la estancia', 'Wall fixture floating in the room', '靠墙设备悬空于房间中'),
      cause: t('Un inodoro, lavabo, fregadero, encimera, electrodoméstico o equipo que va contra un muro no tiene ninguno detrás de ningún lado.', 'A WC, basin, sink, worktop, appliance or unit that goes against a wall has none behind any side.', '应靠墙的设备任何一侧都没有墙。'),
      fix: t('Llevarla contra un muro, con la espalda apoyada en él.', 'Move it against a wall, with its back on it.', '将其移至墙边，背面靠墙。') },
    W_FIXTURE_BACK_TO_ROOM: { family: 'furniture', file: 'src/lint/rules/furniture.ts',
      title: t('Pieza de espaldas a la estancia', 'Fixture with its back to the room', '设备背对房间'),
      cause: t('La pieza toca un muro, pero no con la espalda: está girada o tiene el ancho y el fondo cambiados.', 'The piece touches a wall, but not with its back: it is turned, or its width and depth are swapped.', '家具靠墙但并非背面靠墙：方向或宽深有误。'),
      fix: t('Girarla hasta que la espalda quede contra el muro, o cambiar ancho por fondo.', 'Rotate it until its back is on the wall, or swap width and depth.', '旋转使背面靠墙，或交换宽度与深度。') },
    W_FIXTURE_WRONG_ROOM: { family: 'furniture', file: 'src/lint/rules/furniture.ts',
      title: t('Mueble fuera de su estancia', 'Piece outside its room', '家具超出所属房间'),
      cause: t('El mueble está asignado a una estancia, pero su huella sale de ella.', 'The piece is assigned to a room, but its footprint leaves it.', '家具属于某房间，但占地超出该房间。'),
      fix: t('Moverlo dentro de la estancia o asignarlo a la que ocupa.', 'Move it into the room, or assign it to the room it occupies.', '将其移回房间内，或改为所在房间。') },
    W_FURN_CLEARANCE: { family: 'furniture', file: 'src/lint/rules/furniture.ts',
      title: t('Poco espacio libre delante', 'Not enough clear space in front', '前方净空不足'),
      cause: t('Otro mueble ocupa el espacio libre que la pieza necesita delante para usarse.', 'Another piece stands in the clear space the fixture needs in front to be used.', '其他家具占据了设备前方使用所需的净空。'),
      fix: t('Apartar el otro mueble, girar la pieza hacia suelo libre o llevarla a otro tramo de muro.', 'Move the other piece away, turn the fixture to face clear floor, or move it to another wall run.', '移开其他家具、旋转设备朝向空地，或移至其他墙段。') },
    W_FOOTPRINT_TRANSPOSED: { family: 'furniture', file: 'src/lint/rules/footprint.ts',
      title: t('Ancho y fondo cambiados', 'Width and depth swapped', '宽深颠倒'),
      cause: t('Una pieza que se fabrica con una sola forma tiene el lado largo donde debería tener el corto.', 'A piece made in one shape has its long side where the short one should be.', '单一形状的家具长短边颠倒。'),
      fix: t('Intercambiar ancho y fondo y girarla si hace falta.', 'Swap width and depth, and rotate it if needed.', '交换宽度与深度，必要时旋转。') },
    W_BED_UNDERSIZED: { family: 'furniture', file: 'src/lint/rules/footprint.ts',
      title: t('Cama demasiado pequeña', 'Bed too small', '床过小'),
      cause: t('La cama es más corta o más estrecha que la individual más pequeña que se vende.', 'The bed is shorter or narrower than the smallest single sold.', '床小于市售最小单人床。'),
      fix: t('Darle al menos el largo y el ancho de una cama individual pequeña.', 'Give it at least the length and width of a small single bed.', '至少采用小单人床的长宽。') },
    W_WC_SIDE_CLEARANCE: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Inodoro sin holgura lateral', 'WC without side clearance', '马桶侧向空间不足'),
      cause: t('Un muro, un mueble o el barrido de una puerta queda demasiado cerca del eje del inodoro.', 'A wall, a piece or a door swing is too close to the WC centreline.', '墙、家具或门扇开启范围距马桶中线过近。'),
      fix: t('Desplazar el inodoro a lo largo de su muro o apartar lo que tiene al lado.', 'Slide the WC along its wall, or move what stands beside it.', '沿墙移动马桶，或移开旁边的物体。') },
    W_ACCESSIBLE_WC_SIDE_WALL: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Aseo accesible sin muro lateral cerca', 'Accessible WC without a near side wall', '无障碍卫生间侧墙过远'),
      cause: t('En una estancia accesible, el inodoro queda lejos de todo muro lateral: no hay donde fijar una barra ni apoyarse en la transferencia.', 'In an accessible room the WC stands far from every side wall: nowhere to fix a grab rail or lean on a side transfer.', '无障碍房间中马桶远离侧墙，无法安装扶手。'),
      fix: t('Llevar el inodoro a una esquina, con el eje cerca del muro lateral.', 'Move the WC into a corner, its centreline near the side wall.', '将马桶移至墙角，中线靠近侧墙。') },
    W_FURNITURE_OVER_WINDOW: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Mueble delante de una ventana', 'Furniture in front of a window', '家具遮挡窗户'),
      cause: t('Un mueble alto tapa una ventana, o un mueble pegado al muro tapa un ventanal que llega al suelo.', 'A tall unit covers a window, or a piece against the wall covers a floor-length window.', '高柜遮挡窗户，或靠墙家具遮挡落地窗。'),
      fix: t('Desplazar el mueble a un tramo de muro sin ventana.', 'Move the piece to a stretch of wall with no window.', '将家具移至无窗墙段。') },
    W_HOB_UNDER_WINDOW: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Placa bajo una ventana', 'Hob under a window', '灶台位于窗下'),
      cause: t('La placa de cocina está delante de una ventana.', 'The hob stands in front of a window.', '灶台位于窗前。'),
      fix: t('Llevar la placa a un tramo de encimera sin ventana.', 'Move the hob to a stretch of worktop with no window.', '将灶台移至无窗台面段。') },
    W_HOB_FRIDGE_GAP: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Mueble alto junto a la placa', 'Tall unit beside the hob', '高柜紧邻灶台'),
      cause: t('Un frigorífico, una columna o un armario alto queda pegado a la placa, sin encimera entre medias.', 'A fridge, a tall column or a tall cabinet stands next to the hob with no worktop between.', '冰箱或高柜紧贴灶台，中间没有台面。'),
      fix: t('Dejar encimera entre la placa y el mueble alto.', 'Leave worktop between the hob and the tall unit.', '在灶台与高柜之间留出台面。') },
    W_HOB_NO_LANDING: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Placa sin encimera a los lados', 'Hob without worktop beside it', '灶台两侧台面不足'),
      cause: t('A un lado o a los dos falta encimera continua donde dejar una olla.', 'One or both sides lack continuous worktop to land a pan.', '一侧或两侧缺少可放锅的连续台面。'),
      fix: t('Alargar la encimera junto a la placa o mover la placa por el tramo.', 'Extend the worktop beside the hob, or move the hob along the run.', '加长灶台旁台面，或沿台面移动灶台。') },
    W_SEAT_FACING_AWAY: { family: 'furniture', file: 'src/lint/rules/furniture-relations.ts',
      title: t('Silla de espaldas a la mesa', 'Chair facing away from its table', '椅子背对桌子'),
      cause: t('Una silla está al alcance de una mesa o escritorio, pero mira hacia otro lado.', 'A chair stands within reach of a table or desk but faces the other way.', '椅子靠近桌子却朝向别处。'),
      fix: t('Girar la silla hacia la mesa.', 'Turn the chair to face the table.', '将椅子转向桌子。') },
    W_SEAT_FACING_WALL: { family: 'furniture', file: 'src/lint/rules/furniture-relations.ts',
      title: t('Sofá o sillón de cara al muro', 'Sofa or armchair facing a wall', '沙发正面贴墙'),
      cause: t('El frente del asiento está sobre la cara de un muro: no se puede sentar nadie.', 'The seat front is on a wall face: nobody can sit on it.', '座椅正面贴墙，无法就座。'),
      fix: t('Girarlo para apoyar la espalda en el muro, o llevarlo hacia la estancia.', 'Turn it so its back is on the wall, or move it into the room.', '旋转使背面靠墙，或移入房间。') },
    W_TABLE_NO_SEAT: { family: 'furniture', file: 'src/lint/rules/room-contents.ts',
      title: t('Mesa sin asientos', 'Table with no seats', '餐桌无座椅'),
      cause: t('Una mesa de comer está en una estancia de día que no tiene ninguna silla ni taburete.', 'A dining table stands in a day room with no chair or stool.', '日间房间中的餐桌没有椅子或凳子。'),
      fix: t('Poner sillas junto a la mesa.', 'Put chairs beside the table.', '在餐桌旁放置椅子。') },
    // SCULPT AL-04 · Estancias y cerramiento.
    W_ROOM_TOO_SMALL: { family: 'rooms', file: 'src/lint/rules/per-room.ts',
      title: t('Estancia demasiado pequeña', 'Room too small', '房间过小'),
      cause: t('La estancia tiene menos superficie de la que su uso hace verosímil.', 'The room is smaller than its use makes plausible.', '房间面积小于其用途的合理值。'),
      fix: t('Agrandar la estancia, unirla a otra o revisar su uso.', 'Enlarge the room, merge it with another, or check its use.', '扩大房间、与其他房间合并或检查其用途。') },
    W_ROOM_TOO_NARROW: { family: 'rooms', file: 'src/lint/rules/per-room.ts',
      title: t('Estancia demasiado estrecha', 'Room too narrow', '房间过窄'),
      cause: t('El lado corto de la estancia es menor que el que el perfil pide para su uso.', 'The room\'s short side is less than the profile asks for its use.', '房间短边小于该配置对其用途的要求。'),
      fix: t('Ensanchar la estancia o cambiar su uso.', 'Widen the room or change its use.', '加宽房间或改变其用途。') },
    W_GARAGE_TOO_NARROW: { family: 'rooms', file: 'src/lint/rules/per-room.ts',
      title: t('Garaje demasiado estrecho', 'Garage too narrow', '车库过窄'),
      cause: t('El garaje no tiene el ancho para aparcar y abrir las puertas del coche.', 'The garage is not wide enough to park and open the car doors.', '车库宽度不足以停车并打开车门。'),
      fix: t('Ensanchar el garaje o contar una plaza menos.', 'Widen the garage or count one bay fewer.', '加宽车库或减少一个车位。') },
    W_BEDROOM_NO_WINDOW: { family: 'rooms', file: 'src/lint/rules/per-room.ts',
      title: t('Dormitorio sin ventana', 'Bedroom with no window', '卧室无窗'),
      cause: t('El dormitorio no tiene ninguna ventana en sus muros.', 'The bedroom has no window on any of its walls.', '卧室墙上没有窗户。'),
      fix: t('Abrir una ventana en un muro exterior del dormitorio o cambiar su uso.', 'Add a window on an exterior wall of the bedroom, or change its use.', '在卧室外墙上开窗或改变其用途。') },
    W_HABITABLE_NO_WINDOW: { family: 'rooms', file: 'src/lint/rules/room-contents.ts',
      title: t('Estancia vividera sin ventana', 'Living space with no window', '起居空间无窗'),
      cause: t('Un salón, comedor o cocina no tiene ninguna ventana en sus muros.', 'A living room, dining room or kitchen has no window on any of its walls.', '客厅、餐厅或厨房墙上没有窗户。'),
      fix: t('Abrir una ventana en un muro exterior, o aceptarlo si la luz llega de otra forma (lucernario, patio).', 'Add a window on an exterior wall, or accept it if light arrives another way (roof light, light well).', '在外墙开窗，或在有天窗、天井采光时接受。') },
    W_BALCONY_NO_DOOR: { family: 'rooms', file: 'src/lint/rules/outdoor.ts',
      title: t('Balcón sin salida', 'Balcony with no way onto it', '阳台无出入口'),
      cause: t('Ninguna puerta ni ventana a ras de suelo llega al balcón: es una losa a la que no se puede salir.', 'No door or floor-level window reaches the balcony: it is a slab nobody can step onto.', '没有门或落地窗通向阳台。'),
      fix: t('Abrir una puerta o una puerta balconera en el muro del que cuelga el balcón.', 'Add a door or a full-height window on the wall the balcony hangs off.', '在阳台所依附的墙上开门或落地窗。') },
    W_ROOM_OVERLAP: { family: 'rooms', file: 'src/ir/checks.ts',
      title: t('Estancias superpuestas', 'Overlapping rooms', '房间重叠'),
      cause: t('Dos estancias interiores comparten suelo: esa superficie se cuenta dos veces.', 'Two indoor rooms share floor: that area is counted twice.', '两个室内房间共用地面，面积被重复计算。'),
      fix: t('Ajustar los contornos para que se toquen sin solaparse.', 'Adjust the outlines so they meet without overlapping.', '调整轮廓，使其相接而不重叠。') },
    W_OUTDOOR_OVERLAPS_ROOM: { family: 'rooms', file: 'src/lint/rules/outdoor.ts',
      title: t('Terraza o balcón sobre una estancia', 'Terrace or balcony over a room', '露台或阳台覆盖房间'),
      cause: t('Una terraza o un balcón se dibuja encima del suelo de una estancia interior.', 'A terrace or balcony is drawn over an indoor room\'s floor.', '露台或阳台绘制在室内房间地面之上。'),
      fix: t('Recortar la terraza o el balcón hasta el muro de la estancia.', 'Trim the terrace or balcony back to the room\'s wall.', '将露台或阳台裁切至房间墙体。') },
    W_ROOM_NO_FIXTURE: { family: 'rooms', file: 'src/lint/rules/per-room.ts',
      title: t('Baño o cocina sin aparatos', 'Bathroom or kitchen with no fixtures', '卫生间或厨房无设备'),
      cause: t('Un baño, aseo o cocina amueblado no tiene ningún aparato de su zona.', 'A furnished bathroom, WC or kitchen has no fixture of its kind.', '已布置的卫生间或厨房没有相应设备。'),
      fix: t('Añadir sus aparatos o revisar el uso de la estancia.', 'Add its fixtures or check the room\'s use.', '添加设备或检查房间用途。') },
    W_ROOM_MISSING_DEFINING: { family: 'rooms', file: 'src/lint/rules/room-contents.ts',
      title: t('Falta la pieza que define la estancia', 'Missing the piece that defines the room', '缺少定义房间的物品'),
      cause: t('Una estancia amueblada no tiene la pieza que define su uso (cama, mesa, fregadero, ducha o bañera, inodoro, lavabo).', 'A furnished room lacks the piece that defines its use (bed, table, sink, shower or bath, WC, basin).', '已布置的房间缺少定义其用途的物品。'),
      fix: t('Añadir la pieza o cambiar el uso de la estancia.', 'Add the piece or change the room\'s use.', '添加该物品或改变房间用途。') },
    W_LABEL_PIECE_MISSING: { family: 'rooms', file: 'src/lint/rules/room-contents.ts',
      title: t('El nombre cita una pieza que no está', 'The name cites a missing piece', '名称提到的物品不存在'),
      cause: t('El nombre de la estancia dice que tiene una pieza («con bañera», «(isla)») que no está dibujada dentro.', 'The room\'s name says it holds a piece ("with bath", "(island)") that is not drawn inside.', '房间名称提到的物品未在房间内绘制。'),
      fix: t('Dibujar la pieza o corregir el nombre.', 'Draw the piece or correct the name.', '绘制该物品或修改名称。') },
    W_ROOM_NOT_ENCLOSED: { family: 'rooms', file: 'src/lint/rules/per-room.ts',
      title: t('Baño o aseo abierto', 'Bathroom or WC not enclosed', '卫生间未封闭'),
      cause: t('Un tramo del borde del baño o aseo no tiene muro: queda abierto a la estancia de al lado.', 'A run of the bathroom or WC edge has no wall: it is open to the next room.', '卫生间边界有一段没有墙体。'),
      fix: t('Prolongar el tabique hasta cerrar el baño; una puerta en el muro vale.', 'Extend the partition to close the bathroom; a door in the wall is fine.', '延长隔墙封闭卫生间；墙上开门即可。') },
    W_BOUNDARY_NO_WALL: { family: 'rooms', file: 'src/lint/rules/enclosure.ts',
      title: t('Estancias sin muro entre ellas', 'Rooms with no wall between them', '房间之间无墙'),
      cause: t('Dos estancias que no forman una planta abierta se tocan a lo largo de un tramo sin muro, puerta ni hueco.', 'Two rooms that are not an open plan meet along a run with no wall, door or opening.', '两个非开放式房间相接处没有墙、门或洞口。'),
      fix: t('Dibujar el muro entre ellas, con su puerta o hueco, o unirlas en una sola estancia.', 'Draw the wall between them, with its door or opening, or merge them into one room.', '在两者之间绘制墙体及门洞，或合并为一个房间。') },
    W_FLOOR_UNASSIGNED: { family: 'rooms', file: 'src/lint/rules/enclosure.ts',
      title: t('Suelo cerrado sin estancia', 'Walled floor in no room', '围合地面不属于任何房间'),
      cause: t('Una zona de suelo cerrada por muros no pertenece a ninguna estancia.', 'A region of floor closed by walls belongs to no room.', '墙体围合的一块地面不属于任何房间。'),
      fix: t('Ampliar las estancias vecinas, dibujar una estancia o acercar los muros; si es un patio o un hueco, dibujarlo como tal.', 'Extend the neighbouring rooms, draw a room, or move the walls in; if it is a courtyard or a shaft, draw it as such.', '扩展相邻房间、绘制新房间或移动墙体。') },
    W_ROOM_OUTSIDE_SHELL: { family: 'rooms', file: 'src/lint/rules/enclosure.ts',
      title: t('Estancia fuera de los muros', 'Room outside the walls', '房间超出墙体'),
      cause: t('Parte del suelo de la estancia queda fuera de los muros del edificio.', 'Part of the room\'s floor lies outside the building\'s walls.', '房间部分地面位于建筑墙体之外。'),
      fix: t('Ajustar la estancia hasta el muro exterior, o mover el muro; si es exterior, dibujarla como terraza o balcón.', 'Bring the room back to the exterior wall, or move the wall; if it is outside, draw it as a terrace or balcony.', '将房间调整至外墙，或移动墙体。') },
    W_WALL_OUTSIDE_SHELL: { family: 'rooms', file: 'src/lint/rules/enclosure.ts',
      title: t('Tabique fuera de la envolvente', 'Partition outside the shell', '隔墙超出外围护'),
      cause: t('Un tabique sale más allá de la cara exterior de la envolvente cerrada.', 'A partition runs past the outer face of the closed shell.', '隔墙超出闭合外围护结构的外表面。'),
      fix: t('Meter el tabique dentro o ampliar la envolvente; un muro de jardín no es un tabique.', 'Move the partition inside or extend the shell; a garden wall is not a partition.', '将隔墙移入或扩展外围护；花园墙不属于隔墙。') },
    W_WALL_END_SHORT: { family: 'rooms', file: 'src/lint/rules/enclosure.ts',
      title: t('Muro que no llega', 'Wall stopping short', '墙体未接上'),
      cause: t('Un muro se queda a unos milímetros del muro hacia el que va y deja una rendija.', 'A wall stops a few millimetres short of the wall it runs toward, leaving a slit.', '墙体距目标墙差几毫米，留下缝隙。'),
      fix: t('Prolongar el muro hasta el otro; si la rendija es un paso, dibujar una puerta o un hueco.', 'Extend the wall to meet the other; if the slit is a way through, draw a door or opening.', '延长墙体使其相接；若为通道，绘制门或洞口。') },
    W_EXTERIOR_RING_OPEN: { family: 'rooms', file: 'src/lint/rules/enclosure.ts',
      title: t('Envolvente abierta', 'Open shell', '外围护不闭合'),
      cause: t('Un muro exterior acaba sin encontrarse con otro: la envolvente del edificio tiene un hueco.', 'An exterior wall ends without meeting another: the building shell has a gap.', '外墙端部未相接，建筑外围护存在缺口。'),
      fix: t('Dibujar el tramo de muro que falta, con su puerta si es una entrada, o cambiar la categoría del muro.', 'Draw the missing run of wall, with its door if it is a way in, or change the wall\'s category.', '补画缺失的墙段，若为入口则加门，或更改墙体类别。') },
    // SCULPT AL-05 · Circulación, accesos y privacidad.
    W_NO_ENTRANCE: { family: 'circulation', file: 'src/lint/rules/entrance.ts',
      title: t('Sin entrada', 'No way in', '没有入口'),
      cause: t('Ninguna puerta ni hueco da al exterior y ninguna escalera llega a la planta.', 'No door or opening gives onto the outside and no stair arrives at the level.', '没有门或洞口通向室外，也没有楼梯到达该楼层。'),
      fix: t('Dibujar la puerta de entrada en un muro exterior, o la escalera que sube a esta planta.', 'Draw the entrance door on an exterior wall, or the stair that leads up to this level.', '在外墙上绘制入户门，或绘制通往该楼层的楼梯。') },
    W_EXTERIOR_DOOR_ONTO_ROOF: { family: 'circulation', file: 'src/lint/rules/entrance.ts',
      title: t('Puerta exterior sobre el tejado', 'Exterior door onto the roof', '外门开向屋顶'),
      cause: t('Una puerta exterior de una planta alta da sobre la cubierta de la planta de abajo: no es una entrada.', 'An exterior door on an upper level opens over the roof of the level below: it is not a way in.', '上层的外门开向下层屋顶：不是入口。'),
      fix: t('Si es una salida a una terraza, dibujar la terraza; si no, cambiar la puerta por una ventana o moverla.', 'If it leads onto a terrace, draw the terrace; otherwise change the door to a window or move it.', '若通向露台，请绘制露台；否则改为窗户或移动该门。') },
    W_ROOM_DISCONNECTED: { family: 'circulation', file: 'src/lint/rules/per-room.ts',
      title: t('Estancia aislada', 'Room cut off', '孤立房间'),
      cause: t('Ninguna puerta, hueco ni tramo sin muro da a la estancia.', 'No door, opening or unwalled run gives onto the room.', '没有门、洞口或无墙段通向该房间。'),
      fix: t('Dibujar la puerta o el hueco por el que se entra; si es un hueco de instalaciones, no dibujarlo como estancia.', 'Draw the door or opening it is entered by; if it is a services shaft, do not draw it as a room.', '绘制进入该房间的门或洞口；若为设备井，不要将其画成房间。') },
    W_ROOM_UNREACHABLE: { family: 'circulation', file: 'src/lint/rules/reachability.ts',
      title: t('Estancia inalcanzable', 'Unreachable room', '无法到达的房间'),
      cause: t('La estancia tiene puertas o huecos, pero ningún camino la une con una entrada.', 'The room has doors or openings, but no route links it to an entrance.', '房间有门或洞口，但没有路径连接到入口。'),
      fix: t('Revisar a qué estancias dan sus puertas y añadir la que falta hacia el resto de la casa.', 'Check which rooms its doors open onto and add the missing one toward the rest of the home.', '检查其门通向哪些房间，并补上通往住宅其他部分的门。') },
    W_BATH_VIA_BEDROOM: { family: 'circulation', file: 'src/lint/rules/reachability.ts',
      title: t('Baño solo por un dormitorio', 'Bathroom only through a bedroom', '只能经卧室到达卫生间'),
      cause: t('Ningún baño ni aseo se alcanza sin atravesar un dormitorio: las visitas no tienen uno.', 'No bathroom or WC can be reached without crossing a bedroom: guests have none.', '不经过卧室无法到达任何卫生间：访客无卫生间可用。'),
      fix: t('Abrir un baño o aseo a una zona común, o añadir uno junto al recibidor o el pasillo.', 'Open a bathroom or WC onto a shared area, or add one next to the hall or corridor.', '让一个卫生间朝公共区域开门，或在玄关、走廊旁增设一个。') },
    W_ROOM_VIA_PRIVATE: { family: 'circulation', file: 'src/lint/rules/privacy.ts',
      title: t('Paso por una estancia privada', 'Access through a private room', '需穿过私密房间'),
      cause: t('Solo se llega a la estancia atravesando un dormitorio, un baño o un aseo.', 'The room can only be reached by crossing a bedroom, bathroom or WC.', '只能穿过卧室或卫生间到达该房间。'),
      fix: t('Darle una puerta a un pasillo o a una zona común.', 'Give it a door onto a corridor or a shared area.', '为其设置一扇通向走廊或公共区域的门。') },
    W_ENTRANCE_INTO_PRIVATE: { family: 'circulation', file: 'src/lint/rules/privacy.ts',
      title: t('Entrada por una estancia privada', 'Entrance into a private room', '入口通向私密房间'),
      cause: t('Todas las entradas dan a un dormitorio, un baño o un aseo.', 'Every way in lands in a bedroom, bathroom or WC.', '所有入口都通向卧室或卫生间。'),
      fix: t('Mover la entrada a un recibidor, pasillo o estancia común.', 'Move the entrance to a hall, corridor or shared room.', '将入口移至玄关、走廊或公共房间。') },
    W_CORRIDOR_DRAWN_INSIDE: { family: 'circulation', file: 'src/lint/rules/privacy.ts',
      title: t('Recibidor dibujado dentro', 'Entrance hall drawn inside', '玄关画在室内'),
      cause: t('Las únicas puertas al exterior dan a un balcón y el recibidor está dibujado dentro de otra estancia: falta la entrada real.', 'The only exterior doors open onto a balcony and the entrance hall is drawn inside another room: the real way in is missing.', '仅有的外门都通向阳台，且玄关画在另一房间内：缺少真正的入口。'),
      fix: t('Llevar el recibidor hasta un muro exterior y dibujar en él la puerta de entrada.', 'Take the hall out to an exterior wall and draw the entrance door on it.', '将玄关延伸至外墙，并在其上绘制入户门。') },
    W_PATH_TOO_NARROW: { family: 'circulation', file: 'src/lint/rules/circulation-facts.ts',
      title: t('Paso estrecho', 'Narrow passage', '通道过窄'),
      cause: t('El camino más ancho desde la entrada se estrecha por debajo del paso libre mínimo en una puerta, un mueble o un muro.', 'The widest route from the entrance narrows below the minimum clear width at a door, a piece of furniture or a wall.', '从入口出发的最宽路径在门、家具或墙体处窄于最小净宽。'),
      fix: t('Ensanchar la puerta, apartar el mueble o abrir el paso.', 'Widen the door, move the furniture or open up the passage.', '加宽门洞、移开家具或拓宽通道。') },
    W_CIRCUITOUS_PATH: { family: 'circulation', file: 'src/lint/rules/circulation-facts.ts',
      title: t('Recorrido con rodeo', 'Roundabout route', '路线迂回'),
      cause: t('Para llegar a la estancia desde la entrada hay que andar mucho más que la línea recta.', 'Reaching the room from the entrance takes a walk much longer than the straight line.', '从入口到该房间的步行距离远长于直线距离。'),
      fix: t('Abrir una puerta o un paso más directo desde una zona común.', 'Open a more direct door or passage from a shared area.', '从公共区域开设更直接的门或通道。') },
    W_ROOM_NO_CLEAR_PATH: { family: 'circulation', file: 'src/lint/rules/circulation.ts',
      title: t('Estancia sin suelo libre', 'Room with no clear floor', '房间无空地'),
      cause: t('Desde la puerta apenas se alcanza suelo libre: los muebles cierran el paso al resto de la estancia.', 'Hardly any clear floor can be reached from the door: furniture closes off the rest of the room.', '从门口几乎无法到达空地：家具阻隔了房间其余部分。'),
      fix: t('Apartar o girar los muebles que tapan la entrada a la estancia.', 'Move or turn the furniture blocking the way into the room.', '移开或旋转挡住房间入口的家具。') },
  });

  // Hallazgo único: lo que mide, frente a qué umbral, con qué fuente y de qué criterio procede.
  // `reference` explícita solo cuando el valor no es un umbral del perfil sino del catálogo de piezas (fondo libre por tipo).
  function finding({ code, ids, levelId = null, status = 'review', measured = null, thresholdKey = null, reference: own = null, profile = DEFAULT_PROFILE, params = {}, message, evidence }) {
    const entry = CATALOG[code];
    if (!entry) throw Error('Código sin catálogo: ' + code);
    if (!message || typeof message.es !== 'string' || typeof message.en !== 'string' || typeof message.zh !== 'string') throw Error('Mensaje sin los tres idiomas: ' + code);
    const reference = thresholdKey ? { key: thresholdKey, ...threshold(profile, thresholdKey) } : own ? { grade: null, ...own } : null;
    return {
      code, family: entry.family, ids: ids.slice(), levelId, status, profile, measured, reference,
      params, message, evidence: evidence || null,
      origin: { ...DONOR, code, file: entry.file }
    };
  }

  const pick = (texts, lang) => texts[lang] || texts.es;
  const attribution = lang => pick(t('Criterio adaptado de ArchLang (MIT, Chan Meng)', 'Criterion adapted from ArchLang (MIT, Chan Meng)', '规则改编自 ArchLang（MIT，Chan Meng）'), lang);

  const api = { DONOR, PROFILES, DEFAULT_PROFILE, CATALOG, profileOf, threshold, finding, pick, attribution };
  if (typeof module === 'object') module.exports = api;
  else root.FloorPlanRulesCore = api;
})(globalThis);
