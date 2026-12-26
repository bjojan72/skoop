// Det merket selv skriver om størrelse og passform på én bestemt modell og versjon.
// Lest 26. desember 2026 på merkenes egne produktsider. Hver rad har kilden og merkets egne ord.
// Reglene: bare merkets egen tekst, aldri anmeldelser eller målinger fra andre. Versjonen må stemme nøyaktig,
// for passformen endrer seg mellom versjoner. At en modell mangler her, betyr at vi ikke har lest noe om den,
// ikke at den er normal i størrelsen.
// «halv» er merkets eget råd i halve størrelser: 0,5 = gå opp en halv, -0,5 = gå ned en halv, 0 = vanlig størrelse.
// Mizuno er lest på merkets side for Australia og New Zealand, der beskrivelsen og en merkelapp ved størrelsesvelgeren
// noen ganger sier ulike ting. De radene er holdt utenfor til vi har lest den europeiske siden.
export const MODELLPASSFORM = [
  // adidas slipper ikke roboter inn. Radene er lest av Jan Rune i vanlig nettleser. adidas bygger rådet på returer.
  { merke: 'adidas', modell: 'Adizero Adios Pro 4', halv: 0.5, sitat: 'Runs small: Based on returns, we recommend you size up. (If you usually wear size 7, order 7.5)', kilde: 'https://www.adidas.com/us/adizero-adios-pro-4-shoes/JR1247.html' },
  { merke: 'Nike', modell: 'Structure 26', halv: 0.5, sitat: 'Liten i størrelsen – vi anbefaler at du bestiller en halv størrelse større', kilde: 'https://www.nike.com/no/t/structure-26-lopesko-for-vei-til-herre-pFJcKv' },
  { merke: 'Nike', modell: 'Streakfly 2', halv: 0.5, sitat: 'Fits small; we recommend ordering a half size up', kilde: 'https://www.nike.com/t/streakfly-2-road-racing-shoes-I1ybhouy' },
  { merke: 'Nike', modell: 'Pegasus 42', halv: null, merknad: 'Mer plass i tåboksen og forfoten enn Pegasus 41', sitat: 'We updated the fit to give you a little extra room at the toes and forefoot compared to the 41.', kilde: 'https://www.nike.com/t/pegasus-42-mens-road-running-shoes-S1bYkOza' },
  { merke: 'On', modell: 'Cloudmonster 2', halv: -0.5, sitat: 'We recommend taking a half size down.', kilde: 'https://www.on.com/en-us/products/cloudmonster-2-m-3me1012/mens/black-frost-shoes-3ME10121197' },
  { merke: 'On', modell: 'Cloudmonster 3', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudmonster-3-m-3mg1005/mens' },
  { merke: 'On', modell: 'Cloudsurfer 2', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudsurfer-2-3mf1012/mens' },
  { merke: 'On', modell: 'Cloudrunner 3', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudrunner-3-m-3mg1007/mens' },
  { merke: 'On', modell: 'Cloudboom Strike', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudboom-strike-3me3048/mens' },
  { merke: 'On', modell: 'Cloudboom Strike 2', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudboom-strike-2-u-3ug3005/mens' },
  { merke: 'On', modell: 'Cloudultra 3', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudultra-3-m-3mf3023/mens' },
  { merke: 'On', modell: 'Cloudsurfer Max', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudsurfer-max-m-3mg1139/mens' },
  { merke: 'On', modell: 'Cloudboom Max', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudboom-max-m-3mf3031/mens' },
  { merke: 'On', modell: 'Cloudflow 5', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudflow-5-m-3mf1011/mens' },
];
