import '../scss/main.scss';

import { get_artdata, get_confdata } from './getData';
import { display_artscore, display_confscore } from './displayData';
import { validate_hbi_artscore_config } from './artscore_utils';
import { globalHBIData } from '../../../js/hbi_common';
import { set_openalex_config } from '../../../js/hbi_openalex';

function add_artscore(data, config, debug = false) {
  // On récupère la ligne du tableau qui contient les données à annoter
  var row = document.getElementById(`row-${data["halId_s"]}`);
  if (debug) {
    console.log("INFO HBI ARTSCORE: <row> to be modified")
    console.log(row);
  }

  // On récupère les données à afficher 
  get_artdata(data, config, debug).then(artData => {
    // On affiche les données 
    display_artscore(row, artData, debug);
  }).catch(error => {
    console.error("ERROR HBI ARTSCORE: Not able to get article details", error)
  })
}

function add_confscore(data, config, debug = false) {
  const row = document.getElementById(`row-${data["halId_s"]}`);
  get_confdata(data, config, debug).then(citations => {
    if (citations) {
      display_confscore(row, citations);
    }
  }).catch(error => {
    console.error("ERROR HBI ARTSCORE: Not able to display citations", error)
  })
}

function hbi_plugin_artscore_make(config, debug = false) {
  // On récupère les infos des articles 
  var data = globalHBIData["ART"];

  // TODO: parallel loop
  for (const d in data) {
    if (debug) {
      console.log("INFO HBI ARTSCORE: Article data to be treated:")
      console.log(data[d]);
    }

    add_artscore(data[d], config, debug);
  }
}

export function hbi_plugin_artscore_start(hbi_config) {
  try {
    validate_hbi_artscore_config(hbi_config)
  } catch (err) {
    console.error("HBI ARTSCORE PLUGIN CONFIG ERROR:", err);
    return -1;
  }

  const debug = hbi_config["plugins"]["artscore"]["debug"];

  if (!hbi_config["plugins"]["artscore"]["doit"]) {
    if (debug) {
      console.warn("HBI: Artscore plugin execution skipped because 'doit' is false.");
    }
    return 0;
  }

  // Display config
  if (debug) {
    console.log("HBI ARTSCORE PLUGIN INFO: config");
    console.log(hbi_config["plugins"]["artscore"]);
  }

  set_openalex_config(hbi_config);

  // Quand l’événement hbiArticleDone est envoyé, on déclenche la création des infos du plugin 
  const config = hbi_config["plugins"]["artscore"];
  if (config["types"].includes("ART")) {
    document.addEventListener("hbiArticleDone", () => {
      hbi_plugin_artscore_make(config, debug);
    });
  }

  // Les communications et posters sont traités une fois toutes les listes chargées
  document.addEventListener("hbiMainDone", () => {
    for (const type of config["types"].filter(t => t !== "ART")) {
      for (const data of globalHBIData[type] ?? []) {
        add_confscore(data, config, debug);
      }
    }
  });
}