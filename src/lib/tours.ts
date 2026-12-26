export type TourStop = {
  title: string;
  caption: string;
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  world?: "earth" | "mars" | "saturn";
};

export type StoryTour = {
  id: string;
  title: string;
  stops: TourStop[];
};

export const STORY_TOURS: StoryTour[] = [
  {
    id: "struthers-1930s",
    title: "Struthers in the 1930s",
    stops: [
      { title: "Lowellville Road", caption: "Part I starts on Lowellville Road, walking into downtown Struthers.", center: [-80.58844, 41.05525], zoom: 16.2, pitch: 58, bearing: 28 },
      { title: "Perry Street", caption: "Perry Street, a high-confidence stop on the walk into town.", center: [-80.5864, 41.05381], zoom: 16.4, pitch: 60, bearing: 40 },
      { title: "Old St. Nicholas", caption: "Old St. Nicholas Church on the hill.", center: [-80.58746, 41.05397], zoom: 16.6, pitch: 62, bearing: -20 },
      { title: "Yellow Creek Bridge", caption: "Yellow Creek Bridge, then Yellow Creek Park to the south.", center: [-80.58836, 41.05504], zoom: 16.2, pitch: 55, bearing: 70 },
      { title: "Bridge Street", caption: "Parts II and III walk the east and west sides of Bridge Street. Historic storefronts stay marked needs-check.", center: [-80.58828, 41.05592], zoom: 16.8, pitch: 64, bearing: 12 },
      { title: "Railroad tracks", caption: "The tracks on Bridge Street, toward the depot and the community Christmas tree.", center: [-80.58822, 41.05622], zoom: 16.5, pitch: 58, bearing: 95 },
      { title: "High School", caption: "Part V ends toward the High School. That pin is needs-check.", center: [-80.5998, 41.05232], zoom: 15.6, pitch: 52, bearing: -30 },
    ],
  },
  {
    id: "cloudcroft-solar",
    title: "From Cloudcroft to the Solar System",
    stops: [
      { title: "Summit Inn", caption: "Start at Summit Inn / Keystone Cabins, Cloudcroft.", center: [-105.7427, 32.95766], zoom: 16.4, pitch: 55, bearing: 18 },
      { title: "Sunspot Highway", caption: "NM-130 / NM-6563 carries the scale-model solar system signs.", center: [-105.78, 32.86], zoom: 11.2, pitch: 48, bearing: 8 },
      { title: "Mars sign", caption: "The Mars highway sign launches the Mars globe.", center: [-105.82, 32.79], zoom: 13.5, pitch: 50, bearing: 24 },
      { title: "Mars", caption: "Mars globe, free NASA / USGS imagery.", center: [0, 12], zoom: 1.2, pitch: 0, bearing: 0, world: "mars" },
      { title: "Saturn", caption: "Saturn globe with the illustrated ring.", center: [0, 28], zoom: 0.95, pitch: 0, bearing: 0, world: "saturn" },
    ],
  },
  {
    id: "auto-supply",
    title: "American Auto Supply Chains",
    stops: [
      { title: "1957 Chevrolet Bel Air", caption: "Rust Belt assembly and suppliers: Flint, Janesville, Youngstown, Cleveland, Akron, Toledo, Detroit.", center: [-83.0, 41.4], zoom: 5.4, pitch: 42, bearing: -12 },
      { title: "2010 Chevrolet", caption: "Lordstown and Detroit-Hamtramck assembly, with illustrative arcs to Mexico, Canada, Japan, Korea, Germany, and China.", center: [-40, 32], zoom: 2.1, pitch: 28, bearing: 8 },
      { title: "Tesla Cybertruck", caption: "Gigafactory Texas, with North American battery, steel, and supplier nodes.", center: [-99.5, 32.5], zoom: 3.4, pitch: 36, bearing: -6 },
    ],
  },
];
