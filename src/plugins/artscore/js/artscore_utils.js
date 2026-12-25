export function validate_hbi_artscore_config(hbi_config) {
    // This function validate that the HBI module configuration variable contains the required values for the artscore plugin
    // Throw an error if some configuration is incorrect
    // Return True if everything is correct

    if (typeof hbi_config === 'undefined') {
        // configuration variable undefined
        throw new Error("hbi_config is not defined");
    }

    // The artscore plugin require specific configuration 
    if (typeof hbi_config["plugins"] === 'undefined') {
        // 'plugins' key in configuration variable is undefined
        throw new Error("'plugins' key in hbi_config is not defined");
    } else if (typeof hbi_config["plugins"]["artscore"] === 'undefined') {
        // 'artscore' key in configuration variable is undefined
        throw new Error("'artscore' key in hbi_config['plugins'] is not defined");
    }

    // Source of the journal impact: "openalex" (default) or "scopus" (CiteScore, requires a key)
    const artscore = hbi_config["plugins"]["artscore"];
    artscore["source"] = artscore["source"] ?? "openalex";
    if (!["openalex", "scopus"].includes(artscore["source"])) {
        throw new Error("'source' in hbi_config['plugins']['artscore'] must be 'openalex' or 'scopus'");
    }
    if (artscore["source"] === "scopus" && !artscore["scopus"]?.["apiKey"]) {
        throw new Error("'apiKey' key in hbi_config['plugins']['artscore']['scopus'] is required when 'source' is 'scopus'");
    }

    // Document types that get a score
    artscore["types"] = artscore["types"] ?? ["ART", "COMM", "POSTER"];
    if (!Array.isArray(artscore["types"]) || artscore["types"].some(t => !["ART", "COMM", "POSTER"].includes(t))) {
        throw new Error("'types' in hbi_config['plugins']['artscore'] must be a list of 'ART', 'COMM', 'POSTER'");
    }

    // Conference ranking: table of the user first, then the SJR quartile among proceedings
    artscore["conferences"] = artscore["conferences"] ?? [];
    artscore["conferenceSjr"] = artscore["conferenceSjr"] ?? true;
    if (!Array.isArray(artscore["conferences"]) || artscore["conferences"].some(c => !c["match"] || !c["rank"] || !c["source"])) {
        throw new Error("'conferences' in hbi_config['plugins']['artscore'] must be a list of { match, rank, source }");
    }

    // Set default value for the 'doit' key
    if (hbi_config["plugins"]["artscore"]["doit"] == 'undefined') {
        hbi_config["plugins"]["artscore"]["doit"] = true;
    }

    // Set default value for the 'debug' key
    if (hbi_config["plugins"]["artscore"]["debug"] == 'undefined') {
        hbi_config["plugins"]["artscore"]["debug"] = false;
    }

    if (hbi_config["plugins"]["artscore"]["debug"]) {
        console.log("Info: Debug mode is activated for HBI plugin artscore");
    }

    return true;
}