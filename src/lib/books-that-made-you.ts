import type { LiteraryGenre } from "@/lib/literary-genres";

export type MadeYouBook = {
  id: string;
  title: string;
  author: string;
  year: number;
  genre: LiteraryGenre;
  country: string;
  setting: string;
  lat: number;
  lng: number;
  story: string;
  gutenbergId: number | null;
  rank?: number;
  birthYear?: number;
};

export type AuthorBirthplace = {
  id: string;
  author: string;
  birthYear: number;
  birthplace: string;
  country: string;
  lat: number;
  lng: number;
  genre: LiteraryGenre;
  signatureWork: string;
  bio: string;
};

export type BookPlace = {
  id: string;
  title: string;
  author: string;
  year: number;
  place: string;
  lat: number;
  lng: number;
  genre: LiteraryGenre;
  country: string;
  gutenbergId: number | null;
  story: string;
};

const CATALOG: MadeYouBook[] = [
  { id: "gatsby", title: "The Great Gatsby", author: "F. Scott Fitzgerald", year: 1925, genre: "Classic/Literary", country: "United States", setting: "Long Island and New York City", lat: 40.8, lng: -73.7, story: "Fitzgerald's 1925 novel follows Jay Gatsby's parties on Long Island and the bright, uneasy world of Jazz Age New York.", gutenbergId: 64317 },
  { id: "sun", title: "The Sun Also Rises", author: "Ernest Hemingway", year: 1926, genre: "Classic/Literary", country: "United States", setting: "Paris and Pamplona", lat: 42.818, lng: -1.644, story: "Hemingway's 1926 novel follows a circle of expatriates from Paris to the festival in Pamplona.", gutenbergId: 67138 },
  { id: "sound", title: "The Sound and the Fury", author: "William Faulkner", year: 1929, genre: "Classic/Literary", country: "United States", setting: "Jefferson, Mississippi", lat: 34.366, lng: -89.519, story: "Faulkner's 1929 novel tells the decline of the Compson family in fictional Jefferson, Mississippi.", gutenbergId: null },
  { id: "farewell", title: "A Farewell to Arms", author: "Ernest Hemingway", year: 1929, genre: "Historical", country: "United States", setting: "Italian Front", lat: 45.9, lng: 13.6, story: "Hemingway's 1929 novel follows an American ambulance driver on the Italian Front in the First World War.", gutenbergId: null },
  { id: "brave", title: "Brave New World", author: "Aldous Huxley", year: 1932, genre: "Sci-Fi/Fantasy", country: "United Kingdom", setting: "London", lat: 51.507, lng: -0.128, story: "Huxley's 1932 novel imagines a controlled future society and opens in a London hatchery.", gutenbergId: null },
  { id: "hobbit", title: "The Hobbit", author: "J. R. R. Tolkien", year: 1937, genre: "Sci-Fi/Fantasy", country: "United Kingdom", setting: "The Shire and the Lonely Mountain", lat: 54.0, lng: -2.0, story: "Tolkien's 1937 tale sends Bilbo Baggins from the Shire toward the Lonely Mountain.", gutenbergId: null },
  { id: "mice", title: "Of Mice and Men", author: "John Steinbeck", year: 1937, genre: "Classic/Literary", country: "United States", setting: "Salinas Valley, California", lat: 36.67, lng: -121.66, story: "Steinbeck's 1937 novella follows two ranch workers through the Salinas Valley.", gutenbergId: null },
  { id: "rebecca", title: "Rebecca", author: "Daphne du Maurier", year: 1938, genre: "Mystery/Thriller", country: "United Kingdom", setting: "Cornwall", lat: 50.3, lng: -4.8, story: "du Maurier's 1938 novel sets a young bride inside Manderley, a country house on the Cornish coast.", gutenbergId: null },
  { id: "grapes", title: "The Grapes of Wrath", author: "John Steinbeck", year: 1939, genre: "Historical", country: "United States", setting: "Route 66 to California", lat: 35.3, lng: -119.0, story: "Steinbeck's 1939 novel follows the Joad family from Oklahoma west along Route 66.", gutenbergId: null },
  { id: "whom", title: "For Whom the Bell Tolls", author: "Ernest Hemingway", year: 1940, genre: "Historical", country: "United States", setting: "Spanish Civil War mountains", lat: 40.9, lng: -4.0, story: "Hemingway's 1940 novel places an American volunteer in the mountains of the Spanish Civil War.", gutenbergId: null },
  { id: "stranger", title: "The Stranger", author: "Albert Camus", year: 1942, genre: "Classic/Literary", country: "France", setting: "Algiers", lat: 36.75, lng: 3.06, story: "Camus's 1942 novel follows Meursault through Algiers and the bright Algerian coast.", gutenbergId: null },
  { id: "prince", title: "The Little Prince", author: "Antoine de Saint-Exupery", year: 1943, genre: "Young Adult", country: "France", setting: "The Sahara", lat: 23.4, lng: 5.0, story: "Saint-Exupery's 1943 tale begins with a pilot stranded in the Sahara.", gutenbergId: null },
  { id: "animal", title: "Animal Farm", author: "George Orwell", year: 1945, genre: "Classic/Literary", country: "United Kingdom", setting: "An English farm", lat: 52.0, lng: -1.5, story: "Orwell's 1945 fable unfolds on a farm in the English countryside.", gutenbergId: null },
  { id: "nineteen", title: "Nineteen Eighty-Four", author: "George Orwell", year: 1949, genre: "Sci-Fi/Fantasy", country: "United Kingdom", setting: "London", lat: 51.507, lng: -0.128, story: "Orwell's 1949 novel sets Winston Smith inside a surveilled London.", gutenbergId: null },
  { id: "catcher", title: "The Catcher in the Rye", author: "J. D. Salinger", year: 1951, genre: "Young Adult", country: "United States", setting: "New York City", lat: 40.78, lng: -73.97, story: "Salinger's 1951 novel follows Holden Caulfield through a few days in New York City.", gutenbergId: null },
  { id: "oldman", title: "The Old Man and the Sea", author: "Ernest Hemingway", year: 1952, genre: "Classic/Literary", country: "United States", setting: "Gulf Stream off Cuba", lat: 23.13, lng: -82.38, story: "Hemingway's 1952 novella follows Santiago out from a Cuban fishing village into the Gulf Stream.", gutenbergId: null },
  { id: "fahrenheit", title: "Fahrenheit 451", author: "Ray Bradbury", year: 1953, genre: "Sci-Fi/Fantasy", country: "United States", setting: "A future American city", lat: 34.05, lng: -118.25, story: "Bradbury's 1953 novel imagines a city where firemen burn books.", gutenbergId: null },
  { id: "flies", title: "Lord of the Flies", author: "William Golding", year: 1954, genre: "Young Adult", country: "United Kingdom", setting: "A Pacific island", lat: -8.0, lng: 160.0, story: "Golding's 1954 novel strands a group of boys on a Pacific island.", gutenbergId: null },
  { id: "rings", title: "The Fellowship of the Ring", author: "J. R. R. Tolkien", year: 1954, genre: "Sci-Fi/Fantasy", country: "United Kingdom", setting: "Middle-earth", lat: 51.75, lng: -1.25, story: "Tolkien's 1954 novel begins the journey from the Shire toward Rivendell and beyond.", gutenbergId: null },
  { id: "mockingbird", title: "To Kill a Mockingbird", author: "Harper Lee", year: 1960, genre: "Historical", country: "United States", setting: "Maycomb, Alabama", lat: 31.4, lng: -87.0, story: "Lee's 1960 novel is set in the fictional Alabama town of Maycomb during the 1930s.", gutenbergId: null },
  { id: "catch22", title: "Catch-22", author: "Joseph Heller", year: 1961, genre: "Classic/Literary", country: "United States", setting: "Pianosa, Italy", lat: 42.58, lng: 10.1, story: "Heller's 1961 novel follows bomber crews stationed on the island of Pianosa.", gutenbergId: null },
  { id: "dune", title: "Dune", author: "Frank Herbert", year: 1965, genre: "Sci-Fi/Fantasy", country: "United States", setting: "Arrakis", lat: 31.0, lng: 4.0, story: "Herbert's 1965 novel centers on the desert planet Arrakis and the struggle for its spice.", gutenbergId: null },
  { id: "flowers", title: "Flowers for Algernon", author: "Daniel Keyes", year: 1966, genre: "Sci-Fi/Fantasy", country: "United States", setting: "New York City", lat: 40.73, lng: -73.99, story: "Keyes's 1966 novel follows Charlie Gordon through a New York experiment and its aftermath.", gutenbergId: null },
  { id: "slaughter", title: "Slaughterhouse-Five", author: "Kurt Vonnegut", year: 1969, genre: "Sci-Fi/Fantasy", country: "United States", setting: "Dresden", lat: 51.05, lng: 13.74, story: "Vonnegut's 1969 novel moves between an American soldier's life and the bombing of Dresden.", gutenbergId: null },
  { id: "godfather", title: "The Godfather", author: "Mario Puzo", year: 1969, genre: "Mystery/Thriller", country: "United States", setting: "New York City", lat: 40.72, lng: -73.99, story: "Puzo's 1969 novel follows the Corleone family through New York and the family's older ties to Sicily.", gutenbergId: null },
  { id: "love", title: "Love Story", author: "Erich Segal", year: 1970, genre: "Classic/Literary", country: "United States", setting: "Cambridge and New York", lat: 42.37, lng: -71.11, story: "Segal's 1970 novel begins at Harvard and follows a short marriage between Cambridge and New York.", gutenbergId: null },
  { id: "watership", title: "Watership Down", author: "Richard Adams", year: 1972, genre: "Adventure/Western", country: "United Kingdom", setting: "Hampshire downs", lat: 51.3, lng: -1.3, story: "Adams's 1972 novel follows a band of rabbits across the Hampshire downs.", gutenbergId: null },
  { id: "carrie", title: "Carrie", author: "Stephen King", year: 1974, genre: "Horror", country: "United States", setting: "Chamberlain, Maine", lat: 44.3, lng: -69.8, story: "King's 1974 novel sets a Maine high school prom inside a town called Chamberlain.", gutenbergId: null },
  { id: "roots", title: "Roots", author: "Alex Haley", year: 1976, genre: "Historical", country: "United States", setting: "The Gambia and the American South", lat: 13.45, lng: -16.58, story: "Haley's 1976 book traces a family from the Gambia across the Atlantic to the American South.", gutenbergId: null },
  { id: "shining", title: "The Shining", author: "Stephen King", year: 1977, genre: "Horror", country: "United States", setting: "Colorado Rockies", lat: 40.35, lng: -105.58, story: "King's 1977 novel isolates a family in a mountain hotel in the Colorado Rockies.", gutenbergId: null },
  { id: "hitchhiker", title: "The Hitchhiker's Guide to the Galaxy", author: "Douglas Adams", year: 1979, genre: "Sci-Fi/Fantasy", country: "United Kingdom", setting: "Earth and deep space", lat: 51.5, lng: -0.12, story: "Adams's 1979 comic novel starts in England just before Earth is demolished.", gutenbergId: null },
  { id: "name", title: "The Name of the Rose", author: "Umberto Eco", year: 1980, genre: "Mystery/Thriller", country: "Italy", setting: "A northern Italian abbey", lat: 45.0, lng: 7.7, story: "Eco's 1980 novel sets a medieval investigation inside an abbey in northern Italy.", gutenbergId: null },
  { id: "color", title: "The Color Purple", author: "Alice Walker", year: 1982, genre: "Classic/Literary", country: "United States", setting: "Rural Georgia", lat: 32.8, lng: -83.6, story: "Walker's 1982 novel follows Celie through rural Georgia and the letters that carry her story.", gutenbergId: null },
  { id: "beloved", title: "Beloved", author: "Toni Morrison", year: 1987, genre: "Historical", country: "United States", setting: "Cincinnati", lat: 39.1, lng: -84.51, story: "Morrison's 1987 novel is set in Cincinnati after the Civil War.", gutenbergId: null },
  { id: "alchemist", title: "The Alchemist", author: "Paulo Coelho", year: 1988, genre: "Adventure/Western", country: "Brazil", setting: "Andalusia and the Egyptian desert", lat: 29.98, lng: 31.13, story: "Coelho's 1988 novel follows a shepherd from Andalusia toward the pyramids of Egypt.", gutenbergId: null },
  { id: "gilead", title: "The Joy Luck Club", author: "Amy Tan", year: 1989, genre: "Classic/Literary", country: "United States", setting: "San Francisco", lat: 37.79, lng: -122.41, story: "Tan's 1989 novel gathers mothers and daughters in San Francisco.", gutenbergId: null },
  { id: "firm", title: "The Firm", author: "John Grisham", year: 1991, genre: "Mystery/Thriller", country: "United States", setting: "Memphis", lat: 35.15, lng: -90.05, story: "Grisham's 1991 thriller places a young lawyer inside a Memphis firm.", gutenbergId: null },
  { id: "bridges", title: "The Bridges of Madison County", author: "Robert James Waller", year: 1992, genre: "Classic/Literary", country: "United States", setting: "Madison County, Iowa", lat: 41.33, lng: -94.02, story: "Waller's 1992 novel is set among the covered bridges of Madison County, Iowa.", gutenbergId: null },
  { id: "client", title: "The Client", author: "John Grisham", year: 1993, genre: "Mystery/Thriller", country: "United States", setting: "Memphis", lat: 35.15, lng: -90.05, story: "Grisham's 1993 thriller follows a boy and a lawyer through Memphis.", gutenbergId: null },
  { id: "giver", title: "The Giver", author: "Lois Lowry", year: 1993, genre: "Young Adult", country: "United States", setting: "A planned community", lat: 41.88, lng: -87.63, story: "Lowry's 1993 novel follows Jonas as he receives the memories of a carefully ordered community.", gutenbergId: null },
  { id: "stone", title: "Harry Potter and the Philosopher's Stone", author: "J. K. Rowling", year: 1997, genre: "Young Adult", country: "United Kingdom", setting: "London and Hogwarts", lat: 51.53, lng: -0.12, story: "Rowling's 1997 novel sends Harry Potter from London toward a hidden school of witchcraft.", gutenbergId: null },
  { id: "hobbit2", title: "A Tree Grows in Brooklyn", author: "Betty Smith", year: 1943, genre: "Classic/Literary", country: "United States", setting: "Brooklyn", lat: 40.69, lng: -73.95, story: "Smith's 1943 novel follows Francie Nolan through the streets of Brooklyn.", gutenbergId: null },
  { id: "east", title: "East of Eden", author: "John Steinbeck", year: 1952, genre: "Classic/Literary", country: "United States", setting: "Salinas Valley", lat: 36.68, lng: -121.66, story: "Steinbeck's 1952 novel sets two families in California's Salinas Valley.", gutenbergId: null },
  { id: "invisible", title: "Invisible Man", author: "Ralph Ellison", year: 1952, genre: "Classic/Literary", country: "United States", setting: "Harlem", lat: 40.81, lng: -73.95, story: "Ellison's 1952 novel moves from the segregated South to Harlem.", gutenbergId: null },
  { id: "onroad", title: "On the Road", author: "Jack Kerouac", year: 1957, genre: "Adventure/Western", country: "United States", setting: "American highways", lat: 39.74, lng: -104.99, story: "Kerouac's 1957 novel follows a cross-country journey along American highways.", gutenbergId: null },
  { id: "atlas", title: "Atlas Shrugged", author: "Ayn Rand", year: 1957, genre: "Classic/Literary", country: "United States", setting: "American railroads and cities", lat: 40.75, lng: -73.99, story: "Rand's 1957 novel follows industrialists and a railroad across the United States.", gutenbergId: null },
  { id: "gone", title: "Gone with the Wind", author: "Margaret Mitchell", year: 1936, genre: "Historical", country: "United States", setting: "Georgia", lat: 33.75, lng: -84.39, story: "Mitchell's 1936 novel follows Scarlett O'Hara through Civil War Georgia.", gutenbergId: null },
  { id: "good", title: "Goodnight Moon", author: "Margaret Wise Brown", year: 1947, genre: "Young Adult", country: "United States", setting: "A quiet bedroom", lat: 40.73, lng: -73.99, story: "Brown's 1947 picture book is a bedtime room-by-room goodnight.", gutenbergId: null },
  { id: "charlotte", title: "Charlotte's Web", author: "E. B. White", year: 1952, genre: "Young Adult", country: "United States", setting: "A Maine farm", lat: 44.5, lng: -69.5, story: "White's 1952 novel is set on a farm where a pig and a spider become friends.", gutenbergId: null },
  { id: "where", title: "Where the Red Fern Grows", author: "Wilson Rawls", year: 1961, genre: "Young Adult", country: "United States", setting: "Ozark Mountains", lat: 36.1, lng: -94.2, story: "Rawls's 1961 novel follows a boy and his hunting dogs in the Ozarks.", gutenbergId: null },
  { id: "outsiders", title: "The Outsiders", author: "S. E. Hinton", year: 1967, genre: "Young Adult", country: "United States", setting: "Tulsa, Oklahoma", lat: 36.15, lng: -95.99, story: "Hinton's 1967 novel follows rival groups of teenagers in Tulsa.", gutenbergId: null },
  { id: "wrinkle", title: "A Wrinkle in Time", author: "Madeleine L'Engle", year: 1962, genre: "Sci-Fi/Fantasy", country: "United States", setting: "A Connecticut house and other worlds", lat: 41.6, lng: -72.7, story: "L'Engle's 1962 novel begins at a Connecticut house and travels across space and time.", gutenbergId: null },
  { id: "martian", title: "The Martian Chronicles", author: "Ray Bradbury", year: 1950, genre: "Sci-Fi/Fantasy", country: "United States", setting: "Mars", lat: 18.4, lng: 77.5, story: "Bradbury's 1950 stories follow human settlement and memory on Mars.", gutenbergId: null },
  { id: "earthsea", title: "A Wizard of Earthsea", author: "Ursula K. Le Guin", year: 1968, genre: "Sci-Fi/Fantasy", country: "United States", setting: "Earthsea", lat: 45.5, lng: -123.0, story: "Le Guin's 1968 novel follows Ged through the islands of Earthsea.", gutenbergId: null },
  { id: "interview", title: "Interview with the Vampire", author: "Anne Rice", year: 1976, genre: "Horror", country: "United States", setting: "New Orleans", lat: 29.95, lng: -90.07, story: "Rice's 1976 novel begins in New Orleans and follows a vampire's long memory.", gutenbergId: null },
  { id: "clan", title: "The Clan of the Cave Bear", author: "Jean M. Auel", year: 1980, genre: "Historical", country: "United States", setting: "Ice Age Europe", lat: 45.0, lng: 15.0, story: "Auel's 1980 novel follows a girl raised by a clan in Ice Age Europe.", gutenbergId: null },
  { id: "hunt", title: "The Hunt for Red October", author: "Tom Clancy", year: 1984, genre: "Mystery/Thriller", country: "United States", setting: "North Atlantic", lat: 50.0, lng: -30.0, story: "Clancy's 1984 thriller follows a Soviet submarine across the North Atlantic.", gutenbergId: null },
  { id: "handmaid", title: "The Handmaid's Tale", author: "Margaret Atwood", year: 1985, genre: "Sci-Fi/Fantasy", country: "Canada", setting: "Cambridge, Massachusetts", lat: 42.37, lng: -71.11, story: "Atwood's 1985 novel sets a theocratic future in Cambridge, Massachusetts.", gutenbergId: null },
  { id: "bean", title: "The Bonfire of the Vanities", author: "Tom Wolfe", year: 1987, genre: "Classic/Literary", country: "United States", setting: "New York City", lat: 40.78, lng: -73.96, story: "Wolfe's 1987 novel follows a Wall Street trader through New York City.", gutenbergId: null },
  { id: "pillars", title: "The Pillars of the Earth", author: "Ken Follett", year: 1989, genre: "Historical", country: "United Kingdom", setting: "Kingsbridge, England", lat: 51.1, lng: -1.8, story: "Follett's 1989 novel follows the building of a cathedral in fictional Kingsbridge.", gutenbergId: null },
  { id: "silence", title: "The Silence of the Lambs", author: "Thomas Harris", year: 1988, genre: "Mystery/Thriller", country: "United States", setting: "Baltimore and the Midwest", lat: 39.29, lng: -76.61, story: "Harris's 1988 thriller sends a trainee agent from Quantico toward a Baltimore asylum.", gutenbergId: null },
  { id: "pelic", title: "The Pelican Brief", author: "John Grisham", year: 1992, genre: "Mystery/Thriller", country: "United States", setting: "New Orleans and Washington", lat: 29.95, lng: -90.07, story: "Grisham's 1992 thriller begins with a law student in New Orleans.", gutenbergId: null },
  { id: "snow", title: "Snow Falling on Cedars", author: "David Guterson", year: 1994, genre: "Mystery/Thriller", country: "United States", setting: "San Piedro Island", lat: 48.5, lng: -122.6, story: "Guterson's 1994 novel sets a murder trial on a fictional island in Puget Sound.", gutenbergId: null },
  { id: "cold", title: "Cold Mountain", author: "Charles Frazier", year: 1997, genre: "Historical", country: "United States", setting: "North Carolina mountains", lat: 35.4, lng: -82.8, story: "Frazier's 1997 novel follows a wounded soldier walking home through the North Carolina mountains.", gutenbergId: null },
  { id: "midnight", title: "Midnight in the Garden of Good and Evil", author: "John Berendt", year: 1994, genre: "Nonfiction/Memoir", country: "United States", setting: "Savannah, Georgia", lat: 32.08, lng: -81.09, story: "Berendt's 1994 nonfiction book follows a murder case through Savannah.", gutenbergId: null },
  { id: "angela", title: "Angela's Ashes", author: "Frank McCourt", year: 1996, genre: "Nonfiction/Memoir", country: "United States", setting: "Limerick, Ireland", lat: 52.66, lng: -8.63, story: "McCourt's 1996 memoir recalls a childhood in Limerick.", gutenbergId: null },
  { id: "into", title: "Into Thin Air", author: "Jon Krakauer", year: 1997, genre: "Nonfiction/Memoir", country: "United States", setting: "Mount Everest", lat: 27.99, lng: 86.93, story: "Krakauer's 1997 account follows a guided climb on Mount Everest.", gutenbergId: null },
  { id: "seabiscuit", title: "Seabiscuit", author: "Laura Hillenbrand", year: 2001, genre: "Nonfiction/Memoir", country: "United States", setting: "American racetracks", lat: 37.8, lng: -122.3, story: "Hillenbrand's 2001 book follows the racehorse Seabiscuit across American tracks.", gutenbergId: null },
  { id: "kiterunner", title: "The Kite Runner", author: "Khaled Hosseini", year: 2003, genre: "Historical", country: "United States", setting: "Kabul", lat: 34.53, lng: 69.17, story: "Hosseini's 2003 novel begins in Kabul and follows two boys into exile.", gutenbergId: null },
  { id: "davinci", title: "The Da Vinci Code", author: "Dan Brown", year: 2003, genre: "Mystery/Thriller", country: "United States", setting: "Paris and London", lat: 48.86, lng: 2.34, story: "Brown's 2003 thriller opens in the Louvre and races through Paris and London.", gutenbergId: null },
  { id: "twilight", title: "Twilight", author: "Stephenie Meyer", year: 2005, genre: "Young Adult", country: "United States", setting: "Forks, Washington", lat: 47.95, lng: -124.39, story: "Meyer's 2005 novel is set in the rainy town of Forks, Washington.", gutenbergId: null },
  { id: "road", title: "The Road", author: "Cormac McCarthy", year: 2006, genre: "Classic/Literary", country: "United States", setting: "A ruined American road", lat: 35.6, lng: -83.5, story: "McCarthy's 2006 novel follows a father and son walking south through a ruined landscape.", gutenbergId: null },
  { id: "help", title: "The Help", author: "Kathryn Stockett", year: 2009, genre: "Historical", country: "United States", setting: "Jackson, Mississippi", lat: 32.3, lng: -90.18, story: "Stockett's 2009 novel is set in Jackson, Mississippi, in the early 1960s.", gutenbergId: null },
  { id: "hunger", title: "The Hunger Games", author: "Suzanne Collins", year: 2008, genre: "Young Adult", country: "United States", setting: "Panem", lat: 38.9, lng: -77.04, story: "Collins's 2008 novel begins in District 12 and moves toward the Capitol.", gutenbergId: null },
  { id: "girl", title: "The Girl with the Dragon Tattoo", author: "Stieg Larsson", year: 2005, genre: "Mystery/Thriller", country: "Sweden", setting: "Stockholm and Hedeby", lat: 59.33, lng: 18.07, story: "Larsson's novel follows a journalist and a hacker from Stockholm to a family island.", gutenbergId: null },
  { id: "life", title: "Life of Pi", author: "Yann Martel", year: 2001, genre: "Adventure/Western", country: "Canada", setting: "Pondicherry and the Pacific", lat: 11.93, lng: 79.83, story: "Martel's 2001 novel begins in Pondicherry and continues on a lifeboat in the Pacific.", gutenbergId: null },
  { id: "kite2", title: "The Book Thief", author: "Markus Zusak", year: 2005, genre: "Historical", country: "Australia", setting: "Molching, Germany", lat: 48.14, lng: 11.58, story: "Zusak's 2005 novel follows a girl in a German town outside Munich during the Second World War.", gutenbergId: null },
  { id: "night", title: "Night", author: "Elie Wiesel", year: 1956, genre: "Nonfiction/Memoir", country: "Romania", setting: "Sighet and Auschwitz", lat: 47.93, lng: 23.89, story: "Wiesel's memoir begins in Sighet and follows a deportation to Auschwitz.", gutenbergId: null },
  { id: "anne", title: "The Diary of a Young Girl", author: "Anne Frank", year: 1947, genre: "Nonfiction/Memoir", country: "Netherlands", setting: "Amsterdam", lat: 52.375, lng: 4.884, story: "Anne Frank's diary records two years in hiding in Amsterdam.", gutenbergId: null },
  { id: "walden", title: "Walden", author: "Henry David Thoreau", year: 1854, genre: "Nonfiction/Memoir", country: "United States", setting: "Walden Pond", lat: 42.439, lng: -71.339, story: "Thoreau's 1854 book records two years beside Walden Pond in Concord.", gutenbergId: 205 },
  { id: "pride", title: "Pride and Prejudice", author: "Jane Austen", year: 1813, genre: "Classic/Literary", country: "United Kingdom", setting: "Hertfordshire", lat: 51.8, lng: -0.2, story: "Austen's 1813 novel follows Elizabeth Bennet through Hertfordshire and Derbyshire.", gutenbergId: 1342 },
  { id: "jane", title: "Jane Eyre", author: "Charlotte Bronte", year: 1847, genre: "Classic/Literary", country: "United Kingdom", setting: "Northern England", lat: 53.8, lng: -1.8, story: "Bronte's 1847 novel follows Jane Eyre from a northern school to Thornfield Hall.", gutenbergId: 1260 },
  { id: "moby", title: "Moby-Dick", author: "Herman Melville", year: 1851, genre: "Adventure/Western", country: "United States", setting: "New Bedford and the open ocean", lat: 41.636, lng: -70.934, story: "Melville's 1851 novel leaves New Bedford aboard the Pequod.", gutenbergId: 2701 },
  { id: "huck", title: "Adventures of Huckleberry Finn", author: "Mark Twain", year: 1884, genre: "Adventure/Western", country: "United States", setting: "Mississippi River", lat: 39.7, lng: -91.4, story: "Twain's 1884 novel follows Huck and Jim down the Mississippi River.", gutenbergId: 76 },
  { id: "treasure", title: "Treasure Island", author: "Robert Louis Stevenson", year: 1883, genre: "Adventure/Western", country: "United Kingdom", setting: "A Caribbean island", lat: 18.2, lng: -77.3, story: "Stevenson's 1883 adventure sends Jim Hawkins from England toward a Caribbean island.", gutenbergId: 120 },
  { id: "dracula", title: "Dracula", author: "Bram Stoker", year: 1897, genre: "Horror", country: "Ireland", setting: "Transylvania and Whitby", lat: 54.486, lng: -0.613, story: "Stoker's 1897 novel moves from Transylvania to Whitby and London.", gutenbergId: 345 },
  { id: "time", title: "The Time Machine", author: "H. G. Wells", year: 1895, genre: "Sci-Fi/Fantasy", country: "United Kingdom", setting: "Richmond and the far future", lat: 51.46, lng: -0.30, story: "Wells's 1895 novel launches a traveler from Richmond into the far future.", gutenbergId: 35 },
  { id: "war", title: "The War of the Worlds", author: "H. G. Wells", year: 1898, genre: "Sci-Fi/Fantasy", country: "United Kingdom", setting: "Surrey and London", lat: 51.32, lng: -0.56, story: "Wells's 1898 novel lands Martian cylinders in the Surrey countryside.", gutenbergId: 36 },
  { id: "call", title: "The Call of the Wild", author: "Jack London", year: 1903, genre: "Adventure/Western", country: "United States", setting: "Yukon", lat: 64.06, lng: -139.43, story: "London's 1903 novel follows Buck from California to the Yukon.", gutenbergId: 215 },
  { id: "white", title: "White Fang", author: "Jack London", year: 1906, genre: "Adventure/Western", country: "United States", setting: "Yukon", lat: 63.7, lng: -135.0, story: "London's 1906 novel follows a wolf-dog through the Yukon gold country.", gutenbergId: 910 },
  { id: "eighty", title: "Around the World in Eighty Days", author: "Jules Verne", year: 1873, genre: "Adventure/Western", country: "France", setting: "London and a global route", lat: 51.507, lng: -0.128, story: "Verne's 1873 novel sends Phileas Fogg east from London on a wager to circle the world.", gutenbergId: 103 },
  { id: "moon", title: "From the Earth to the Moon", author: "Jules Verne", year: 1865, genre: "Sci-Fi/Fantasy", country: "France", setting: "Florida launch and the Moon", lat: 28.5, lng: -80.6, story: "Verne's 1865 novel launches a projectile toward the Moon from Florida.", gutenbergId: 83 },
  { id: "mars", title: "A Princess of Mars", author: "Edgar Rice Burroughs", year: 1912, genre: "Sci-Fi/Fantasy", country: "United States", setting: "Arizona and Mars", lat: 34.5, lng: -112.0, story: "Burroughs's 1912 novel carries John Carter from an Arizona cave to Mars.", gutenbergId: 62 },
  { id: "rough", title: "Roughing It", author: "Mark Twain", year: 1872, genre: "Nonfiction/Memoir", country: "United States", setting: "Nevada and the West", lat: 39.16, lng: -119.77, story: "Twain's 1872 memoir follows a stagecoach journey to Nevada and the western territories.", gutenbergId: 3177 },
  { id: "beagle", title: "The Voyage of the Beagle", author: "Charles Darwin", year: 1839, genre: "Nonfiction/Memoir", country: "United Kingdom", setting: "Galapagos and South America", lat: -0.74, lng: -90.31, story: "Darwin's journal follows HMS Beagle along South America and the Galapagos.", gutenbergId: 944 },
  { id: "powell", title: "The Exploration of the Colorado River and Its Canyons", author: "John Wesley Powell", year: 1895, genre: "Nonfiction/Memoir", country: "United States", setting: "Grand Canyon", lat: 36.1, lng: -112.1, story: "Powell's account follows the 1869 expedition down the Green and Colorado rivers.", gutenbergId: 8082 },
  { id: "lewis", title: "The Journals of Lewis and Clark", author: "Meriwether Lewis", year: 1814, genre: "Nonfiction/Memoir", country: "United States", setting: "Missouri River to the Pacific", lat: 46.2, lng: -123.8, story: "The expedition journals follow Lewis and Clark from the Missouri River to the Pacific.", gutenbergId: 8419 },
  { id: "muir", title: "My First Summer in the Sierra", author: "John Muir", year: 1911, genre: "Nonfiction/Memoir", country: "United Kingdom", setting: "Yosemite Sierra", lat: 37.75, lng: -119.59, story: "Muir's 1911 book records a summer with sheep and mountains in the Sierra Nevada.", gutenbergId: 32540 },
  { id: "cowboy", title: "The Log of a Cowboy", author: "Andy Adams", year: 1903, genre: "Adventure/Western", country: "United States", setting: "Texas to Montana trail", lat: 31.0, lng: -100.0, story: "Adams's 1903 novel follows a cattle drive from the Rio Grande toward Montana.", gutenbergId: 3441 },
];

export const AUTHOR_BIRTHPLACES: AuthorBirthplace[] = [
  { id: "fitzgerald", author: "F. Scott Fitzgerald", birthYear: 1896, birthplace: "Saint Paul, Minnesota", country: "United States", lat: 44.95, lng: -93.09, genre: "Classic/Literary", signatureWork: "The Great Gatsby", bio: "F. Scott Fitzgerald was born in Saint Paul in 1896 and wrote The Great Gatsby in 1925." },
  { id: "hemingway", author: "Ernest Hemingway", birthYear: 1899, birthplace: "Oak Park, Illinois", country: "United States", lat: 41.89, lng: -87.79, genre: "Classic/Literary", signatureWork: "The Sun Also Rises", bio: "Ernest Hemingway was born in Oak Park, Illinois, in 1899." },
  { id: "twain", author: "Mark Twain", birthYear: 1835, birthplace: "Florida, Missouri", country: "United States", lat: 39.49, lng: -91.79, genre: "Adventure/Western", signatureWork: "Adventures of Huckleberry Finn", bio: "Mark Twain was born Samuel Clemens in Florida, Missouri, in 1835." },
  { id: "melville", author: "Herman Melville", birthYear: 1819, birthplace: "New York City", country: "United States", lat: 40.71, lng: -74.01, genre: "Adventure/Western", signatureWork: "Moby-Dick", bio: "Herman Melville was born in New York City in 1819." },
  { id: "london", author: "Jack London", birthYear: 1876, birthplace: "San Francisco, California", country: "United States", lat: 37.77, lng: -122.42, genre: "Adventure/Western", signatureWork: "The Call of the Wild", bio: "Jack London was born in San Francisco in 1876." },
  { id: "verne", author: "Jules Verne", birthYear: 1828, birthplace: "Nantes, France", country: "France", lat: 47.22, lng: -1.55, genre: "Adventure/Western", signatureWork: "Around the World in Eighty Days", bio: "Jules Verne was born in Nantes in 1828." },
  { id: "wells", author: "H. G. Wells", birthYear: 1866, birthplace: "Bromley, Kent", country: "United Kingdom", lat: 51.41, lng: 0.02, genre: "Sci-Fi/Fantasy", signatureWork: "The War of the Worlds", bio: "H. G. Wells was born in Bromley in 1866." },
  { id: "stoker", author: "Bram Stoker", birthYear: 1847, birthplace: "Clontarf, Dublin", country: "Ireland", lat: 53.36, lng: -6.21, genre: "Horror", signatureWork: "Dracula", bio: "Bram Stoker was born in Clontarf, Dublin, in 1847." },
  { id: "burroughs", author: "Edgar Rice Burroughs", birthYear: 1875, birthplace: "Chicago, Illinois", country: "United States", lat: 41.88, lng: -87.63, genre: "Sci-Fi/Fantasy", signatureWork: "A Princess of Mars", bio: "Edgar Rice Burroughs was born in Chicago in 1875." },
  { id: "darwin", author: "Charles Darwin", birthYear: 1809, birthplace: "Shrewsbury, England", country: "United Kingdom", lat: 52.71, lng: -2.75, genre: "Nonfiction/Memoir", signatureWork: "The Voyage of the Beagle", bio: "Charles Darwin was born in Shrewsbury in 1809." },
  { id: "powell", author: "John Wesley Powell", birthYear: 1834, birthplace: "Mount Morris, New York", country: "United States", lat: 42.73, lng: -77.87, genre: "Nonfiction/Memoir", signatureWork: "The Exploration of the Colorado River and Its Canyons", bio: "John Wesley Powell was born in Mount Morris, New York, in 1834." },
  { id: "lewis", author: "Meriwether Lewis", birthYear: 1774, birthplace: "Albemarle County, Virginia", country: "United States", lat: 38.03, lng: -78.48, genre: "Nonfiction/Memoir", signatureWork: "The Journals of Lewis and Clark", bio: "Meriwether Lewis was born in Albemarle County, Virginia, in 1774." },
  { id: "muir", author: "John Muir", birthYear: 1838, birthplace: "Dunbar, Scotland", country: "United Kingdom", lat: 56.0, lng: -2.52, genre: "Nonfiction/Memoir", signatureWork: "My First Summer in the Sierra", bio: "John Muir was born in Dunbar, Scotland, in 1838." },
  { id: "adams", author: "Andy Adams", birthYear: 1859, birthplace: "Whitley County, Indiana", country: "United States", lat: 41.15, lng: -85.5, genre: "Adventure/Western", signatureWork: "The Log of a Cowboy", bio: "Andy Adams was born in Whitley County, Indiana, in 1859." },
  { id: "austen", author: "Jane Austen", birthYear: 1775, birthplace: "Steventon, Hampshire", country: "United Kingdom", lat: 51.23, lng: -1.22, genre: "Classic/Literary", signatureWork: "Pride and Prejudice", bio: "Jane Austen was born in Steventon, Hampshire, in 1775." },
  { id: "lee", author: "Harper Lee", birthYear: 1926, birthplace: "Monroeville, Alabama", country: "United States", lat: 31.53, lng: -87.32, genre: "Historical", signatureWork: "To Kill a Mockingbird", bio: "Harper Lee was born in Monroeville, Alabama, in 1926." },
  { id: "orwell", author: "George Orwell", birthYear: 1903, birthplace: "Motihari, India", country: "India", lat: 26.65, lng: 84.92, genre: "Classic/Literary", signatureWork: "Nineteen Eighty-Four", bio: "George Orwell was born Eric Blair in Motihari in 1903." },
  { id: "tolkien", author: "J. R. R. Tolkien", birthYear: 1892, birthplace: "Bloemfontein", country: "South Africa", lat: -29.12, lng: 26.21, genre: "Sci-Fi/Fantasy", signatureWork: "The Hobbit", bio: "J. R. R. Tolkien was born in Bloemfontein in 1892 and later lived in England." },
  { id: "steinbeck", author: "John Steinbeck", birthYear: 1902, birthplace: "Salinas, California", country: "United States", lat: 36.68, lng: -121.66, genre: "Classic/Literary", signatureWork: "The Grapes of Wrath", bio: "John Steinbeck was born in Salinas, California, in 1902." },
  { id: "morrison", author: "Toni Morrison", birthYear: 1931, birthplace: "Lorain, Ohio", country: "United States", lat: 41.45, lng: -82.18, genre: "Historical", signatureWork: "Beloved", bio: "Toni Morrison was born in Lorain, Ohio, in 1931." },
];

export const PLACES_IN_BOOKS: BookPlace[] = [
  { id: "place-eighty", title: "Around the World in Eighty Days", author: "Jules Verne", year: 1873, place: "London Reform Club", lat: 51.506, lng: -0.132, genre: "Adventure/Western", country: "France", gutenbergId: 103, story: "Phileas Fogg begins the wager in London." },
  { id: "place-powell", title: "The Exploration of the Colorado River and Its Canyons", author: "John Wesley Powell", year: 1895, place: "Grand Canyon", lat: 36.1, lng: -112.1, genre: "Nonfiction/Memoir", country: "United States", gutenbergId: 8082, story: "Powell's boats enter the Grand Canyon." },
  { id: "place-call", title: "The Call of the Wild", author: "Jack London", year: 1903, place: "Dawson, Yukon", lat: 64.06, lng: -139.43, genre: "Adventure/Western", country: "United States", gutenbergId: 215, story: "Buck reaches the Yukon gold country." },
  { id: "place-white", title: "White Fang", author: "Jack London", year: 1906, place: "Yukon River", lat: 63.7, lng: -135.0, genre: "Adventure/Western", country: "United States", gutenbergId: 910, story: "White Fang travels the Yukon River corridor." },
  { id: "place-rough", title: "Roughing It", author: "Mark Twain", year: 1872, place: "Virginia City, Nevada", lat: 39.31, lng: -119.65, genre: "Nonfiction/Memoir", country: "United States", gutenbergId: 3177, story: "Twain reports from the Nevada mining towns." },
  { id: "place-huck", title: "Adventures of Huckleberry Finn", author: "Mark Twain", year: 1884, place: "Mississippi River near Hannibal", lat: 39.71, lng: -91.36, genre: "Adventure/Western", country: "United States", gutenbergId: 76, story: "Huck and Jim travel the Mississippi." },
  { id: "place-beagle", title: "The Voyage of the Beagle", author: "Charles Darwin", year: 1839, place: "Galapagos Islands", lat: -0.74, lng: -90.31, genre: "Nonfiction/Memoir", country: "United Kingdom", gutenbergId: 944, story: "Darwin studies the Galapagos during the Beagle voyage." },
  { id: "place-lewis", title: "The Journals of Lewis and Clark", author: "Meriwether Lewis", year: 1814, place: "Fort Clatsop", lat: 46.13, lng: -123.88, genre: "Nonfiction/Memoir", country: "United States", gutenbergId: 8419, story: "The expedition winters near the Pacific at Fort Clatsop." },
  { id: "place-muir", title: "My First Summer in the Sierra", author: "John Muir", year: 1911, place: "Yosemite Valley", lat: 37.75, lng: -119.59, genre: "Nonfiction/Memoir", country: "United Kingdom", gutenbergId: 32540, story: "Muir walks the Sierra above Yosemite." },
  { id: "place-cowboy", title: "The Log of a Cowboy", author: "Andy Adams", year: 1903, place: "Dodge City, Kansas", lat: 37.75, lng: -100.02, genre: "Adventure/Western", country: "United States", gutenbergId: 3441, story: "The cattle drive passes through Dodge City." },
  { id: "place-moby", title: "Moby-Dick", author: "Herman Melville", year: 1851, place: "New Bedford, Massachusetts", lat: 41.636, lng: -70.934, genre: "Adventure/Western", country: "United States", gutenbergId: 2701, story: "Ishmael ships out from New Bedford." },
  { id: "place-dracula", title: "Dracula", author: "Bram Stoker", year: 1897, place: "Whitby, England", lat: 54.486, lng: -0.613, genre: "Horror", country: "Ireland", gutenbergId: 345, story: "The Demeter runs ashore at Whitby." },
  { id: "place-moon", title: "From the Earth to the Moon", author: "Jules Verne", year: 1865, place: "Stone's Hill, Florida", lat: 28.5, lng: -80.6, genre: "Sci-Fi/Fantasy", country: "France", gutenbergId: 83, story: "The moon launch is set in Florida." },
  { id: "place-war", title: "The War of the Worlds", author: "H. G. Wells", year: 1898, place: "Horsell Common, Surrey", lat: 51.32, lng: -0.56, genre: "Sci-Fi/Fantasy", country: "United Kingdom", gutenbergId: 36, story: "The first Martian cylinder lands on Horsell Common." },
  { id: "place-mars", title: "A Princess of Mars", author: "Edgar Rice Burroughs", year: 1912, place: "Arizona cave country", lat: 34.5, lng: -112.0, genre: "Sci-Fi/Fantasy", country: "United States", gutenbergId: 62, story: "John Carter leaves Earth from an Arizona cave." },
  { id: "place-gatsby", title: "The Great Gatsby", author: "F. Scott Fitzgerald", year: 1925, place: "Long Island Sound", lat: 40.85, lng: -73.7, genre: "Classic/Literary", country: "United States", gutenbergId: 64317, story: "Gatsby's mansion faces the Sound." },
  { id: "place-sun", title: "The Sun Also Rises", author: "Ernest Hemingway", year: 1926, place: "Pamplona, Spain", lat: 42.818, lng: -1.644, genre: "Classic/Literary", country: "United States", gutenbergId: 67138, story: "The festival scenes unfold in Pamplona." },
];

export function isPublicDomainBook(book: { year: number; gutenbergId: number | null }) {
  return Boolean(book.gutenbergId) && book.year < 1931;
}

export function publicDomainShelf() {
  return CATALOG.filter((book) => isPublicDomainBook(book)).map((book) => ({
    id: book.gutenbergId as number,
    title: book.title,
    authors: [book.author],
    year: book.year,
    story: book.story,
  }));
}

export function topTenBooks(birthYear: number): MadeYouBook[] {
  const teenStart = birthYear + 12;
  const teenEnd = birthYear + 18;
  const scored = CATALOG.map((book) => {
    const inTeen = book.year >= teenStart && book.year <= teenEnd;
    const distance = inTeen ? 0 : Math.min(Math.abs(book.year - teenStart), Math.abs(book.year - teenEnd));
    const classicBoost = book.year < 1931 ? 1 : 0;
    return { book, score: distance * 10 - classicBoost };
  }).sort((a, b) => a.score - b.score || b.book.year - a.book.year || a.book.title.localeCompare(b.book.title));
  const picked: MadeYouBook[] = [];
  const seen = new Set<string>();
  for (const row of scored) {
    if (seen.has(row.book.id)) continue;
    seen.add(row.book.id);
    picked.push({ ...row.book, rank: picked.length + 1, birthYear });
    if (picked.length === 10) break;
  }
  return picked;
}

export function findBook(id: string) {
  return CATALOG.find((book) => book.id === id) ?? PLACES_IN_BOOKS.find((place) => place.id === id) ?? null;
}
