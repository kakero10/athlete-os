import { NavLink, Route, Routes } from 'react-router-dom';
import { fa } from '../i18n/fa';
import Today from '../features/today/Today';
import Calendar from '../features/calendar/Calendar';
import Log from '../features/log/Log';
import Profile from '../features/profile/Profile';
export default function App() {
  return <>
    <main><Routes>
      <Route path="/" element={<Today />} /><Route path="/calendar" element={<Calendar />} />
      <Route path="/log" element={<Log />} /><Route path="/profile" element={<Profile />} />
    </Routes></main>
    <nav>
      <NavLink to="/" end>{fa.today}</NavLink><NavLink to="/calendar">{fa.calendar}</NavLink>
      <NavLink to="/log">{fa.log}</NavLink><NavLink to="/profile">{fa.profile}</NavLink>
    </nav>
  </>;
}
