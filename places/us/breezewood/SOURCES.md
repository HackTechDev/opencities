# Breezewood field references

Checked January 2, 2027 UTC. The [village](https://www.openstreetmap.org/node/158316704) is an [unincorporated town](https://en.wikipedia.org/wiki/Breezewood,_Pennsylvania) in East Providence Township. The map centers on Lincoln Highway. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. The building files identify each source way and the photos used to interpret it.

## Photographs

- Famartin, December 14, 2015. [Toward the Travel Plaza](https://commons.wikimedia.org/wiki/File:2015-12-14_11_19_25_View_west_along_the_non-freeway_portion_of_Interstate_70_and_east_along_U.S._Route_30_in_Breezewood,_Pennsylvania.jpg), [diner across the junction](https://commons.wikimedia.org/wiki/File:2015-12-14_11_20_01_View_east_along_Interstate_70_at_the_end_of_the_non-freeway_multiplex_with_westbound_U.S._Route_30_in_Breezewood,_Pennsylvania.jpg) and [forecourt and diner](https://commons.wikimedia.org/wiki/File:2015-12-14_11_19_59_View_east_along_the_non-freeway_portion_of_Interstate_70_and_west_along_U.S._Route_30_in_Breezewood,_Pennsylvania.jpg). [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Ben Schumin, May 2, 2006. [Lincoln Highway facing east](https://commons.wikimedia.org/wiki/File:Breezewood,_Pennsylvania.jpg), [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/). The historic view shows the long gift shop wall. It cannot establish current occupancy.
- Arandomphotographer, January 3, 2024. [Looking west through the interchange](https://commons.wikimedia.org/wiki/File:Breezewood_Pennsylvania_As_Seen_From_Inside_a_Car.jpg). WeaponizingArchitecture, May 23, 2024. [Breezewood from the approach](https://commons.wikimedia.org/wiki/File:Breezewood,_Pennsylvania_(2024).jpg). Both [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The latter shows the green hotel roof, dark restaurant roof and lighter building wings.
- [National Map overhead view](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?bbox=-78.24075,39.9981,-78.233,40.0007&bboxSR=4326&imageSR=3857&size=1322,580&adjustAspectRatio=false&format=jpg&f=image), USDA and USGS, public domain. Source photography dates vary.

## Heights and shapes

Map services and data available from U.S. Geological Survey, National Geospatial Program. The builder measured 84 of 85 buildings using the [2019 Pennsylvania Northcentral B1 collection](https://usgs-lidar-public.s3.us-west-2.amazonaws.com/PA_Northcentral_B1_2019/ept.json), [public domain](https://registry.opendata.aws/usgs-lidar/). One kept its prior estimate. The shape files describe model dimensions. They omit independent height facts where a single high point could be equipment.

We separately checked the same flight by reading the point cloud at EPT depths 0 through 11. Use Web Mercator offsets from 39.9995, −78.237 multiplied by the cosine of the latitude. Compare the median ground elevation of class 2 returns within 4 m of the footprint, including its interior, to class 1 returns at least 0.9 m inside the outline. Inspect the upper returns in 5 m or 2.5 m squares aligned with the long walls. For a gable, compare neighboring sections to locate the ridge. Class 1 includes objects other than roofs.

| Site | Ground and upper returns | Ground elevation | Median and 97th percentile above ground |
| --- | ---: | ---: | ---: |
| Gateway Travel Plaza | 1,530 and 5,673 | 411.44 m | 8.60 and 12.30 m |
| Crawford’s Museum & Gift Shop | 1,492 and 1,374 | 409.00 m | 5.06 and 5.86 m |
| Holiday Inn Express | 3,991 and 7,033 | 401.74 m | 8.99 and 19.81 m |
| Pizza Hut | 864 and 792 | 395.99 m | 5.85 and 8.74 m |
| Former Classic American Diner | 422 and 475 | 396.98 m | 3.64 and 4.97 m |

The gable endpoints, setbacks, porch columns, trim, colors and windows are estimates. See [the modeling notes](LESSONS.md). The diner was marked disused in the map. A tour stop identifies a building and does not establish that a business is open.

The importer picked up a fast-food tag on [way 151505186](https://www.openstreetmap.org/way/151505186) even though its other tags mark the site abandoned and the structure demolished. That entry was removed from the street directory. Recheck it if you regenerate the layer.
