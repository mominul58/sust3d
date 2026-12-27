# SUST 3D campus Map

Interactive 3D map of Shahjalal University of Science and Technology, Sylhet, by Md. Mominul Islam (Department of GEE, SUST). A personal project, not an official university map.

It is a static site: there is nothing to build. Upload this folder to any web host.

## Correcting a building

Open `buildings.js`. Each line is one building:

- `en`, `bn`: names in English and Bangla
- `fl`: number of floors
- `src`: `1` if you have checked the floor count, `0` if it is an estimate (the map then says so)
- `st`: look, one of `brick`, `white`, `cream`, `glass`, `shed`, `mosque`
- `note`, `nbn`: short description in English and Bangla

Entries named "Campus building" have no name on OpenStreetMap yet.

## Sources and licence

Map data in `campus-data.js` and the footprints in `buildings.js` are © OpenStreetMap contributors, available under the Open Database Licence (ODbL) 1.0. Keep that credit visible. 3D engine: three.js (MIT, see `lib/three-LICENSE.txt`).
Hill heights, trees, people, vehicles and most floor counts are estimated or symbolic.

Tree shapes, leaf, bark and grass textures: EZ-Tree by Dan Greenheck (MIT, see `lib/ez-tree-LICENSE.txt`). People: shaped from the MakeHuman base mesh (CC0).
