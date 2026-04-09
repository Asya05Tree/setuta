SELECT "Id", "Name", "NormalizedName", array_to_string("Sources", ',') AS srcs
FROM "Drugs"
WHERE "NormalizedName" ILIKE '%дуфалак%'
   OR "NormalizedName" ILIKE '%пантенол%'
ORDER BY "NormalizedName", "Name";

SELECT '---refs---' AS sep;

SELECT "Id", "Source", "Name", "NameNormalized"
FROM "DrugReferences"
WHERE "NameNormalized" ILIKE '%дуфалак%'
   OR "NameNormalized" ILIKE '%пантенол%'
ORDER BY "NameNormalized", "Name";
