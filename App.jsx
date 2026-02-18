import React, { useState, useEffect, useRef } from 'react';
import { Heart, MapPin, MessageCircle, Search, Calendar, Droplet, X, Send, Menu, Users, Phone, Mail, ArrowLeft } from 'lucide-react';

const BloodDonationTracker = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [userMessage, setUserMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [camps, setCamps] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCamp, setSelectedCamp] = useState(null);
  const [donations, setDonations] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [sortByDistance, setSortByDistance] = useState(false);
  const [locationError, setLocationError] = useState('');
  const chatEndRef = useRef(null);
  const mapRef = useRef(null);

  // Initialize sample blood donation camps
  useEffect(() => {
    const sampleCamps = [
      { id: 1, name: "City Central Blood Bank", address: "123 Main St, Downtown", lat: 13.0827, lng: 77.5877, contact: "+91 98765 43210", time: "9 AM - 6 PM", bloodTypes: ["A+", "B+", "O+", "AB+"] },
      { id: 2, name: "Community Health Center", address: "456 Park Ave, North", lat: 13.0500, lng: 77.6000, contact: "+91 98765 43211", time: "8 AM - 5 PM", bloodTypes: ["A-", "B-", "O-", "AB-"] },
      { id: 3, name: "Red Cross Blood Camp", address: "789 Lake Rd, East", lat: 13.1000, lng: 77.5500, contact: "+91 98765 43212", time: "10 AM - 7 PM", bloodTypes: ["A+", "O+", "B+"] },
      { id: 4, name: "University Medical Camp", address: "321 College St, West", lat: 13.0700, lng: 77.6200, contact: "+91 98765 43213", time: "9 AM - 4 PM", bloodTypes: ["O+", "A+", "AB+"] }
    ];
    setCamps(sampleCamps);
  }, []);

  // Get user's current location
  const getUserLocation = () => {
    setLocationError('');
    
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    // Show loading state
    setLocationError('Getting your location...');
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setUserLocation(newLocation);
        setSortByDistance(true);
        setLocationError(''); // Clear loading message
        console.log('Location obtained:', newLocation);
      },
      (error) => {
        console.error('Geolocation error:', error);
        
        switch(error.code) {
          case error.PERMISSION_DENIED:
            setLocationError('Location access denied. Please enable location permissions in your browser settings.');
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError('Location information unavailable. Please try again.');
            break;
          case error.TIMEOUT:
            setLocationError('Location request timed out. Please try again.');
            break;
          default:
            setLocationError('An error occurred while getting your location. Please try again.');
        }
        
        // Fallback: Use default location (Bangalore)
        const fallbackLocation = { lat: 13.0827, lng: 77.5877 };
        setUserLocation(fallbackLocation);
        setSortByDistance(true);
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
      }
    );
  };

  // Calculate distance between two points using Haversine formula
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return distance.toFixed(2);
  };

  // Load Google Maps
  useEffect(() => {
    if (activeTab === 'map' && !window.google) {
      const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
      if (!apiKey) {
        console.error('Google Maps API key not found in environment variables');
        return;
      }
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }, [activeTab]);

  // Initialize map when tab changes to map
  useEffect(() => {
    if (activeTab === 'map' && window.google && mapRef.current) {
      const mapCenter = userLocation || { lat: 13.0827, lng: 77.5877 };
      const map = new window.google.maps.Map(mapRef.current, {
        center: mapCenter,
        zoom: 12
      });

      // Add user location marker if available
      if (userLocation) {
        new window.google.maps.Marker({
          position: userLocation,
          map: map,
          title: 'Your Location',
          icon: {
            url: 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png'
          }
        });
      }

      camps.forEach(camp => {
        const marker = new window.google.maps.Marker({
          position: { lat: camp.lat, lng: camp.lng },
          map: map,
          title: camp.name
        });

        const distance = userLocation 
          ? calculateDistance(userLocation.lat, userLocation.lng, camp.lat, camp.lng)
          : null;

        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="padding: 10px;">
              <h3 style="margin: 0 0 8px 0; color: #dc2626;">${camp.name}</h3>
              <p style="margin: 4px 0;"><strong>Address:</strong> ${camp.address}</p>
              <p style="margin: 4px 0;"><strong>Contact:</strong> ${camp.contact}</p>
              <p style="margin: 4px 0;"><strong>Timings:</strong> ${camp.time}</p>
              ${distance ? `<p style="margin: 4px 0;"><strong>Distance:</strong> ${distance} km</p>` : ''}
            </div>
          `
        });

        marker.addListener('click', () => {
          infoWindow.open(map, marker);
        });
      });
    }
  }, [activeTab, camps, userLocation]);

  const handleChatSubmit = async () => {
    if (!userMessage.trim()) return;

    const newUserMessage = { role: 'user', content: userMessage };
    setChatMessages(prev => [...prev, newUserMessage]);
    setUserMessage('');
    setIsLoading(true);

    try {
      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) {
        throw new Error('Groq API key not found. Please add VITE_GROQ_API_KEY to .env.local');
      }

      // Build messages array for Groq
      const messages = [
        {
          role: 'system',
          content: 'You are a helpful blood donation assistant. Provide accurate information about blood donation eligibility, benefits, process, blood types, donation intervals, health requirements, and answer any questions users have about blood donation. Be concise, friendly, and encouraging.'
        },
        ...chatMessages,
        newUserMessage
      ];

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: messages,
          temperature: 0.7,
          max_tokens: 1000,
          top_p: 1
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Groq API Error:', errorData);
        throw new Error(`API Error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();
      const assistantMessage = data.choices[0].message.content;
      
      setChatMessages(prev => [...prev, { role: 'assistant', content: assistantMessage }]);
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `Error: ${error.message}`
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const filteredCamps = camps.filter(camp =>
    camp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    camp.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Sort camps by distance if user location is available
  const sortedCamps = sortByDistance && userLocation
    ? [...filteredCamps].sort((a, b) => {
        const distA = parseFloat(calculateDistance(userLocation.lat, userLocation.lng, a.lat, a.lng));
        const distB = parseFloat(calculateDistance(userLocation.lat, userLocation.lng, b.lat, b.lng));
        return distA - distB;
      })
    : filteredCamps;

  const [donationForm, setDonationForm] = useState({
    name: '',
    bloodType: '',
    date: '',
    location: ''
  });

  const handleDonationSubmit = () => {
    if (!donationForm.name || !donationForm.bloodType || !donationForm.date || !donationForm.location) {
      alert('Please fill all fields');
      return;
    }
    const newDonation = {
      id: Date.now(),
      ...donationForm
    };
    setDonations(prev => [newDonation, ...prev]);
    setDonationForm({ name: '', bloodType: '', date: '', location: '' });
    alert('Donation registered successfully!');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50">
      {/* Header */}
      <header className="bg-red-600 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Heart className="w-8 h-8" fill="white" />
              <h1 className="text-2xl font-bold">Blood Donation Tracker</h1>
            </div>
            <nav className="hidden md:flex gap-6">
              <button onClick={() => setActiveTab('home')} className={`hover:text-red-200 ${activeTab === 'home' ? 'border-b-2 border-white' : ''}`}>Home</button>
              <button onClick={() => setActiveTab('map')} className={`hover:text-red-200 ${activeTab === 'map' ? 'border-b-2 border-white' : ''}`}>Find Camps</button>
              <button onClick={() => setActiveTab('donate')} className={`hover:text-red-200 ${activeTab === 'donate' ? 'border-b-2 border-white' : ''}`}>Register Donation</button>
              <button onClick={() => setActiveTab('history')} className={`hover:text-red-200 ${activeTab === 'history' ? 'border-b-2 border-white' : ''}`}>History</button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {activeTab !== 'home' && (
          <button
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 mb-6 text-red-600 hover:text-red-700 font-semibold transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </button>
        )}
        
        {activeTab === 'home' && (
          <div>
            <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
              <h2 className="text-4xl font-bold text-red-600 mb-4">Save Lives, Donate Blood</h2>
              <p className="text-gray-600 text-lg mb-6">Every donation can save up to three lives. Join our community of heroes today.</p>
              <div className="grid md:grid-cols-3 gap-6">
                <button 
                  onClick={() => setActiveTab('donate')}
                  className="bg-red-50 p-6 rounded-xl hover:bg-red-100 transition cursor-pointer text-left"
                >
                  <Users className="w-12 h-12 text-red-600 mb-3" />
                  <h3 className="text-xl font-bold mb-2">Join Community</h3>
                  <p className="text-gray-600">Be part of a life-saving network</p>
                </button>
                <button 
                  onClick={() => setActiveTab('map')}
                  className="bg-red-50 p-6 rounded-xl hover:bg-red-100 transition cursor-pointer text-left"
                >
                  <MapPin className="w-12 h-12 text-red-600 mb-3" />
                  <h3 className="text-xl font-bold mb-2">Find Camps</h3>
                  <p className="text-gray-600">Locate nearby donation centers</p>
                </button>
                <button 
                  onClick={() => setActiveTab('history')}
                  className="bg-red-50 p-6 rounded-xl hover:bg-red-100 transition cursor-pointer text-left"
                >
                  <Calendar className="w-12 h-12 text-red-600 mb-3" />
                  <h3 className="text-xl font-bold mb-2">Track Donations</h3>
                  <p className="text-gray-600">Monitor your donation history</p>
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-2xl font-bold text-red-600 mb-4">Why Donate Blood?</h3>
                <ul className="space-y-3 text-gray-700">
                  <li className="flex items-start gap-2">
                    <Heart className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                    <span>Save up to 3 lives with one donation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Heart className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                    <span>Free health screening and blood tests</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Heart className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                    <span>Reduces risk of heart disease</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Heart className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                    <span>Burns calories and promotes wellness</span>
                  </li>
                </ul>
              </div>

              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-2xl font-bold text-red-600 mb-4">Eligibility Criteria</h3>
                <ul className="space-y-3 text-gray-700">
                  <li className="flex items-start gap-2">
                    <Droplet className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                    <span>Age: 18-65 years</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Droplet className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                    <span>Weight: Minimum 50 kg</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Droplet className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                    <span>Good health with no infections</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Droplet className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                    <span>3 months gap between donations</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'map' && (
          <div>
            <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
              <h2 className="text-3xl font-bold text-red-600 mb-4">Find Blood Donation Camps Near You</h2>
              
              <div className="flex gap-3 mb-4 flex-wrap">
                <button
                  onClick={getUserLocation}
                  disabled={locationError === 'Getting your location...'}
                  className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <MapPin className="w-5 h-5" />
                  {locationError === 'Getting your location...' ? 'Getting Location...' : 'Get My Location'}
                </button>
                
                {userLocation && locationError !== 'Getting your location...' && (
                  <button
                    onClick={() => {
                      setSortByDistance(!sortByDistance);
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition font-semibold ${
                      sortByDistance 
                        ? 'bg-green-600 text-white hover:bg-green-700' 
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    {sortByDistance ? '✓ Sorted by Distance' : 'Sort by Distance'}
                  </button>
                )}

                {userLocation && locationError !== 'Getting your location...' && (
                  <button
                    onClick={() => {
                      setUserLocation(null);
                      setSortByDistance(false);
                      setLocationError('');
                    }}
                    className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition font-semibold"
                  >
                    <X className="w-5 h-5" />
                    Clear Location
                  </button>
                )}
              </div>

              {locationError && locationError !== 'Getting your location...' && !locationError.includes('denied') && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-4">
                  ⚠️ {locationError}
                  {userLocation && <span className="block mt-1 text-sm">Using default location (Bangalore) for now.</span>}
                </div>
              )}

              {locationError && locationError.includes('denied') && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
                  🔒 {locationError}
                  <div className="mt-2 text-sm">
                    <strong>To enable location:</strong>
                    <ul className="list-disc ml-5 mt-1">
                      <li>Click the lock icon in your browser's address bar</li>
                      <li>Allow location access for this site</li>
                      <li>Refresh the page and try again</li>
                    </ul>
                  </div>
                </div>
              )}

              {locationError === 'Getting your location...' && (
                <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg mb-4 flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <span>Detecting your location...</span>
                </div>
              )}

              {userLocation && locationError !== 'Getting your location...' && !locationError.includes('denied') && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4">
                  ✓ Location detected successfully! Showing camps sorted by distance.
                </div>
              )}
              
              <div className="relative">
                <Search className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search by name or location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl shadow-lg p-4 h-[500px] overflow-y-auto">
                <h3 className="text-xl font-bold text-red-600 mb-4">
                  {sortByDistance && userLocation ? 'Nearest Camps' : 'Available Camps'} ({sortedCamps.length})
                </h3>
                <div className="space-y-4">
                  {sortedCamps.map(camp => {
                    const distance = userLocation 
                      ? calculateDistance(userLocation.lat, userLocation.lng, camp.lat, camp.lng)
                      : null;
                    
                    return (
                      <div key={camp.id} className={`border rounded-lg p-4 transition cursor-pointer ${selectedCamp?.id === camp.id ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-red-300'}`} onClick={() => setSelectedCamp(camp)}>
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-bold text-lg text-gray-800">{camp.name}</h4>
                          {distance && (
                            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-semibold">
                              {distance} km away
                            </span>
                          )}
                        </div>
                        <p className="text-gray-600 text-sm mt-1 flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {camp.address}
                        </p>
                        <p className="text-gray-600 text-sm mt-1 flex items-center gap-2">
                          <Phone className="w-4 h-4" />
                          {camp.contact}
                        </p>
                        <p className="text-gray-600 text-sm mt-1 flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {camp.time}
                        </p>
                        <div className="flex gap-2 mt-2">
                          {camp.bloodTypes.map(type => (
                            <span key={type} className="bg-red-100 text-red-600 px-2 py-1 rounded text-xs font-semibold">{type}</span>
                          ))}
                        </div>
                        {selectedCamp?.id === camp.id && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const mapsUrl = userLocation 
                                ? `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${camp.lat},${camp.lng}`
                                : `https://www.google.com/maps/search/${camp.lat},${camp.lng}`;
                              window.open(mapsUrl, '_blank');
                            }}
                            className="w-full mt-3 bg-red-600 text-white py-2 rounded-lg font-semibold hover:bg-red-700 transition flex items-center justify-center gap-2"
                          >
                            <MapPin className="w-4 h-4" />
                            Get Directions
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-lg overflow-hidden h-[500px]">
                <div ref={mapRef} className="w-full h-full">
                  <div className="flex items-center justify-center h-full bg-gray-100 text-gray-500">
                    <div className="text-center">
                      <MapPin className="w-16 h-16 mx-auto mb-4 text-red-400" />
                      <p>Map will load here</p>
                      <p className="text-sm mt-2">Add your Google Maps API key to enable the map</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'donate' && (
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold text-red-600 mb-6">Register Your Donation</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-gray-700 font-semibold mb-2">Full Name</label>
                <input 
                  type="text" 
                  value={donationForm.name}
                  onChange={(e) => setDonationForm({...donationForm, name: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" 
                />
              </div>
              <div>
                <label className="block text-gray-700 font-semibold mb-2">Blood Type</label>
                <select 
                  value={donationForm.bloodType}
                  onChange={(e) => setDonationForm({...donationForm, bloodType: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="">Select Blood Type</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>
              <div>
                <label className="block text-gray-700 font-semibold mb-2">Donation Date</label>
                <input 
                  type="date" 
                  value={donationForm.date}
                  onChange={(e) => setDonationForm({...donationForm, date: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" 
                />
              </div>
              <div>
                <label className="block text-gray-700 font-semibold mb-2">Location/Camp Name</label>
                <input 
                  type="text" 
                  value={donationForm.location}
                  onChange={(e) => setDonationForm({...donationForm, location: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" 
                />
              </div>
              <button 
                onClick={handleDonationSubmit}
                className="w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 transition"
              >
                Register Donation
              </button>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <h2 className="text-3xl font-bold text-red-600 mb-6">Your Donation History</h2>
            {donations.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Droplet className="w-16 h-16 mx-auto mb-4 text-red-300" />
                <p>No donations recorded yet</p>
                <p className="text-sm mt-2">Register your first donation to get started!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {donations.map(donation => (
                  <div key={donation.id} className="border border-gray-200 rounded-lg p-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-lg">{donation.name}</h4>
                      <p className="text-gray-600 text-sm">Blood Type: {donation.bloodType}</p>
                      <p className="text-gray-600 text-sm">Location: {donation.location}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-red-600 font-semibold">{donation.date}</p>
                      <span className="bg-green-100 text-green-600 px-3 py-1 rounded-full text-xs font-semibold">Completed</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* AI Chatbot Button */}
      <button
        onClick={() => setShowChat(!showChat)}
        className="fixed bottom-6 right-6 bg-red-600 text-white p-4 rounded-full shadow-2xl hover:bg-red-700 transition z-50"
      >
        {showChat ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>

      {/* Chatbot Window */}
      {showChat && (
        <div className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col z-50">
          <div className="bg-red-600 text-white p-4 rounded-t-2xl flex items-center gap-3">
            <Heart className="w-6 h-6" fill="white" />
            <h3 className="font-bold text-lg">Blood Donation Assistant</h3>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {chatMessages.length === 0 && (
              <div className="text-center text-gray-500 mt-8">
                <MessageCircle className="w-12 h-12 mx-auto mb-3 text-red-300" />
                <p className="font-semibold">How can I help you today?</p>
                <p className="text-sm mt-2">Ask me anything about blood donation!</p>
              </div>
            )}
            
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3 rounded-lg ${msg.role === 'user' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-800'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 p-3 rounded-lg">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          
          <div onSubmit={(e) => { e.preventDefault(); handleChatSubmit(); }} className="p-4 border-t">
            <div className="flex gap-2">
              <input
                type="text"
                value={userMessage}
                onChange={(e) => setUserMessage(e.target.value)}
                onKeyPress={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleChatSubmit(); }}}
                placeholder="Ask about blood donation..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                disabled={isLoading}
              />
              <button
                onClick={handleChatSubmit}
                disabled={isLoading}
                className="bg-red-600 text-white p-2 rounded-lg hover:bg-red-700 transition disabled:opacity-50"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BloodDonationTracker;