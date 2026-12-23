import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { LOGIN_PATH } from '../lib/authPaths';
import { Ic } from './Icons';
import '../styles/partnerPortalCard.css';

export function PartnerPortalCard() {
  const { L } = useApp();

  return (
    <div className="pp-card">
      <div className="pp-info">
        <div className="pp-ic">
          <Ic name="users" size={24} />
        </div>
        <div className="pp-copy">
          <h3>{L('Partner portal', 'भागीदार पोर्टल')}</h3>
          <p>
            {L(
              'Partner organisations sign in to see and manage their people across HiiVE hackathons and events — participants, attendees, speakers, jury members and mentors.',
              'भागीदार संस्था HiiVE हॅकेथॉन आणि कार्यक्रमांमधील त्यांचे सहभागी, उपस्थित, वक्ते, परीक्षक आणि मार्गदर्शक पाहण्यासाठी व व्यवस्थापित करण्यासाठी साइन इन करू शकतात.'
            )}
          </p>
        </div>
      </div>
      <div className="pp-act">
        <Link to={LOGIN_PATH} className="btn btn-navy pp-btn">
          <Ic name="users" size={17} />
          <span>{L('Partner login', 'भागीदार लॉगिन')}</span>
        </Link>
      </div>
    </div>
  );
}
