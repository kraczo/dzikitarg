/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import Archive from './pages/Archive';
import Checkout from './pages/Checkout';
import CreateItem from './pages/CreateItem';
import EditItem from './pages/EditItem';
import EditProfile from './pages/EditProfile';
import Favorites from './pages/Favorites';
import Home from './pages/Home';
import ItemDetail from './pages/ItemDetail';
import LiveStream from './pages/LiveStream';
import MyOrders from './pages/MyOrders';
import MySales from './pages/MySales';
import Profile from './pages/Profile';
import Search from './pages/Search';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Archive": Archive,
    "Checkout": Checkout,
    "CreateItem": CreateItem,
    "EditItem": EditItem,
    "EditProfile": EditProfile,
    "Favorites": Favorites,
    "Home": Home,
    "ItemDetail": ItemDetail,
    "LiveStream": LiveStream,
    "MyOrders": MyOrders,
    "MySales": MySales,
    "Profile": Profile,
    "Search": Search,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};