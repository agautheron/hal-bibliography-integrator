import scimago_data from '../data/scimago-proceedings.json';
import { fetchOpenAlexWork } from '../../../js/hbi_openalex';
import { normalizeIssn, normalizeTitle } from './scimago';

/* Publishers whose DOI prefix identifies a proceedings series: { prefix: ISSN } */
const DOI_SERIES = {
    "10.1117/12.": "0277786X", // Proceedings of SPIE
    "10.2352/ei.": "24701173", // IS&T Electronic Imaging
};

let index = null;

function getIndex() {
    if (index === null) {
        index = { issn: new Map(), title: new Map() };
        for (const p of scimago_data["proceedings"]) {
            for (const issn of p["Issn"].split(",").map(normalizeIssn).filter(Boolean)) {
                index.issn.set(issn, p);
            }
            // Homonyms are rejected
            const title = normalizeTitle(p["Title"]);
            index.title.set(title, index.title.has(title) ? null : p);
        }
    }
    return index;
}

const cleanDoi = (doi) => String(doi ?? "").trim().toLowerCase();

/* Names of the event and of its proceedings, as written in HAL */
const names = (data) => [data["conferenceTitle_s"], data["source_s"]].flat().filter(Boolean).map(normalizeTitle);

/*
Entry of config["conferences"] for this publication. "match" is either a DOI prefix
("10.1364/ECBO") or whole words of the conference name ("Photonics Europe").
*/
function matchUserTable(data, table) {
    const doi = cleanDoi(data["doiId_s"]);
    return table.find(({ match }) => {
        if (/^10\.\d+\//.test(match)) {
            return doi.startsWith(cleanDoi(match));
        }
        const words = normalizeTitle(match);
        return words !== "" && names(data).some(name => ` ${name} `.includes(` ${words} `));
    });
}

async function matchScimago(data) {
    const { issn: byIssn, title: byTitle } = getIndex();
    const find = (issns) => issns.flat().map(i => byIssn.get(normalizeIssn(i))).find(Boolean);
    const doi = cleanDoi(data["doiId_s"]);

    const prefix = Object.keys(DOI_SERIES).find(p => doi.startsWith(p));
    const found = find([data["journalIssn_s"], data["journalEissn_s"], DOI_SERIES[prefix]])
        ?? names(data).map(name => byTitle.get(name)).find(Boolean);
    if (found || !doi) {
        return found;
    }

    // Same request as the citations: sent only once
    const source = (await fetchOpenAlexWork(doi))["primary_location"]?.["source"];
    return find([source?.["issn_l"], source?.["issn"] ?? []]);
}

/*
Rank of a conference: { rank, level (1 to 4, for the color), label, title, url }
    1. config["conferences"], the ranking table of the user
    2. SJR quartile among the proceedings of scimago, computed by this plugin
*/
export async function fetchConferenceRank(data, config) {
    const entry = matchUserTable(data, config["conferences"]);
    if (entry) {
        return {
            "rank": entry["rank"],
            "level": entry["level"],
            "label": entry["source"],
            "title": `${entry["match"]}: ${entry["rank"]} (${entry["source"]})`,
            "url": entry["url"],
        };
    }

    const found = config["conferenceSjr"] ? await matchScimago(data) : undefined;
    if (!found) {
        throw new Error("Conference not found in any ranking");
    }

    const total = scimago_data["proceedings"].length;
    const level = Math.ceil(4 * found["Position"] / total);
    return {
        "rank": `Q${level}`,
        "level": level,
        "label": `SJR proceedings ${scimago_data["year"]}`,
        "title": `${found["Title"]}: SJR ${found["SJR"]}, ranked ${found["Position"]} of ${total} conference proceedings. `
            + "Quartile computed by this module among all proceedings, not an official Scimago quartile.",
        "url": `https://www.scimagojr.com/journalsearch.php?q=${found["Sourceid"]}&tip=sid&clean=0`,
    };
}
