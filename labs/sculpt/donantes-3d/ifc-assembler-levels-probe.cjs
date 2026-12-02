'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = process.cwd();
const intake = require(path.join(root, 'js', 'plan-intake.js'));
const projectCore = require(path.join(root, 'js', 'project-core.js'));
const source = JSON.parse(fs.readFileSync(path.join(root, 'tests', 'fixtures', 'intake', 'vivienda-ifc-extract.json'), 'utf8'));

function secondStorey(elevationMm) {
  function offset(item) {
    const shift = point => ({ ...point, x: point.x + 12000 });
    return { ...item, minH: item.minH + elevationMm, maxH: item.maxH + elevationMm,
      ...(item.points && { points: item.points.map(shift) }),
      ...(item.polygon && { polygon: item.polygon.map(shift) }),
      ...(item.name && { name: 'Upper ' + item.name }) };
  }
  return {
    walls: [...source.walls, ...source.walls.slice(0, 4).map(offset)],
    openings: [...source.openings, ...source.openings.map(offset)],
    spaces: [...source.spaces, ...source.spaces.map(offset)]
  };
}

for (const height of [3200, 2500]) {
  const extracted = secondStorey(height);
  const { project, report } = intake.ifcToProject(extracted, { name: 'Storey selection audit' });
  projectCore.validate(project);
  assert.equal(report.storeys, 2);
  assert.equal(extracted.walls.length, 9);
  console.log(JSON.stringify({ secondBandMm: height, sourceWalls: extracted.walls.length,
    report, pickedUpperSpaces: project.rooms.filter(r => r.name.startsWith('Upper ')).length,
    projectSchema: project.schema, scale: project.scale.confidence,
    preservesIfcGlobalIds: project.walls.some(w => 'globalId' in w || 'ifcGlobalId' in w) }));
}
