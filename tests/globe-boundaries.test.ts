import test from "node:test";
import assert from "node:assert/strict";
import { feature } from "topojson-client";
import { geoContains } from "d3-geo";
import type { GeometryCollection, Topology } from "topojson-specification";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const worldTopology = require("visionscarto-world-atlas/world/110m.json") as unknown;

test("the displayed world boundary dataset includes Crimea within Ukraine", () => {
  const topology = worldTopology as unknown as Topology<{ countries: GeometryCollection }>;
  const countries = feature(topology, topology.objects.countries) as GeoJSON.FeatureCollection;
  const ukraine = countries.features.find((country) => country.properties?.name === "Ukraine");
  const russia = countries.features.find((country) => country.properties?.name === "Russia");
  assert.ok(ukraine, "Ukraine geometry must exist");
  assert.ok(russia, "Russia geometry must exist");
  const crimeaInterior: [number, number] = [34, 45];
  assert.equal(geoContains(ukraine, crimeaInterior), true, "Crimea should be represented within Ukraine's internationally recognized boundary");
  assert.equal(geoContains(russia, crimeaInterior), false, "Crimea must not be represented within Russia's country geometry");
});
