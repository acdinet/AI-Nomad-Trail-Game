(function (root) {
  const stops = [
    { name: 'New York City, NY', miles: 0 },
    { name: 'Scranton, PA', miles: 120 },
    { name: 'State College, PA', miles: 250 },
    { name: 'Pittsburgh, PA', miles: 390 },
    { name: 'Cleveland, OH', miles: 520 },
    { name: 'Toledo, OH', miles: 635 },
    { name: 'South Bend, IN', miles: 785 },
    { name: 'Chicago, IL', miles: 880 },
    { name: 'Des Moines, IA', miles: 1210 },
    { name: 'Omaha, NE', miles: 1350 },
    { name: 'North Platte, NE', miles: 1580 },
    { name: 'Cheyenne, WY', miles: 1800 },
    { name: 'Laramie, WY', miles: 1850 },
    { name: 'Rock Springs, WY', miles: 2070 },
    { name: 'Salt Lake City, UT', miles: 2250 },
    { name: 'Elko, NV', miles: 2480 },
    { name: 'Winnemucca, NV', miles: 2600 },
    { name: 'Reno, NV', miles: 2770 },
    { name: 'Sacramento, CA', miles: 2900 },
    { name: 'San Francisco, CA', miles: 3000 }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = stops;
  else root.ROUTE_STOPS = stops;
})(typeof globalThis !== 'undefined' ? globalThis : this);
