# Reproduce the input CSVs

Save the source files locally and check the SHA-256 of each source before preparing it. The converter works offline. Source access date is December 26, 2026 (UTC+8).

| Source | SHA-256 of source file | Download |
| --- | --- | --- |
| NYC TLC Green Taxi, July 2025 | `bbd6f9e5955570521df5c6dd40c1a75b37cccd730fcaff4fb50bcd32d2d35f69` | [July Parquet](https://d37ci6vzurychx.cloudfront.net/trip-data/green_tripdata_2025-07.parquet) |
| NYC TLC Green Taxi, August 2025 | `ebaab192c199b850b0244e10c90622e472c1d4f2851168f950c9f75fe8db18d1` | [August Parquet](https://d37ci6vzurychx.cloudfront.net/trip-data/green_tripdata_2025-08.parquet) |
| NYC TLC Green Taxi, September 2025 | `932ea2cb6a56f83c4389148ce73427b07a63106375b607a361cd107cf7a32042` | [September Parquet](https://d37ci6vzurychx.cloudfront.net/trip-data/green_tripdata_2025-09.parquet) |
| 2024 ACS 1-year table B11001, states and DC | `8e20afcbde59d33122de02e35e29ef12ed883d3a5ce1e20e09d24daa696c602a` | [Census Reporter JSON](https://api.censusreporter.org/1.0/data/show/acs2024_1yr?table_ids=B11001&geo_ids=040%7C01000US) |

Install `pyarrow` in the Python environment used to convert TLC Parquet. The ACS converter uses only the standard library. The third argument is a new UTF-8 CSV file.

```sh
python prepare.py tlc green_tripdata_2025-07.parquet july.csv
python prepare.py tlc green_tripdata_2025-08.parquet august.csv
python prepare.py tlc green_tripdata_2025-09.parquet september.csv
python prepare.py acs source.json acs.csv
```

TLC output preserves source row order and categorical fields, including `VendorID` and `DOLocationID`. The nine fee columns and `target` (`total_amount`) use exact integer cents. An amount with fractional cents causes validation to fail. Missing values are empty cells. Expected outputs are 48,205 July rows, 46,306 August rows and 48,893 September rows, excluding the header. [NYC TLC trip record data](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page)

ACS output contains 153 rows, including 102 train and 51 test rows. Each row uses the same five published household counts for a jurisdiction and one of three published aggregates selected by `group`. IDs retain the source geography ID. `region` and `division` use the official Census crosswalk. Sorting state FIPS codes within each division and holding out positions 2, 5 and 8 keeps each jurisdiction's records on one side of `split`. Use `split` to select rows and `target` as the reported total. [U.S. Census Bureau table definitions](https://api.census.gov/data/2024/acs/acs1/groups/B11001.html) · [Census regions and divisions](https://www2.census.gov/geo/pdfs/maps-data/maps/reference/us_regdiv.pdf#page=2)
