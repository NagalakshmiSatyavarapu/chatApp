import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import assets from '../assets/assets.js';
import { AuthContext } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';

const ProfilePage = () => {
  const { authUser, updateProfile } = useContext(AuthContext);

  // start with empty strings (prevents uncontrolled -> controlled warnings)
  const [selectedImg, setSelectedImage] = useState(null);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const navigate = useNavigate();

  // When authUser becomes available, populate input states
  useEffect(() => {
    if (authUser) {
      setName(authUser.fullName || '');
      setBio(authUser.bio || '');
    }
  }, [authUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (!selectedImg) {
        await updateProfile({ fullName: name, bio });
        toast.success("Profile updated successfully!");
        navigate('/');
        return;
      }

      const reader = new FileReader();
      reader.readAsDataURL(selectedImg);

      reader.onload = async () => {
        const base64Image = reader.result;
        await updateProfile({ profilePic: base64Image, fullName: name, bio });

        toast.success("Profile updated successfully!");
        navigate('/');
      };

      reader.onerror = () => toast.error("Image reading failed");

    } catch (err) {
      toast.error("Failed to update profile");
    }
  };

  return (
    <div className='min-h-screen bg-cover bg-no-repeat flex items-center justify-center'>
      <div className='w-5/6 max-w-2xl backdrop-blur-2xl text-gray-300 border-2
      border-gray-600 flex items-center justify-between max-sm:flex-col-reverse 
      rounded-lg'>

        <form onSubmit={handleSubmit} className='flex flex-col gap-5 p-10 flex-1'>
          <h3 className='text-lg'>Profile details</h3>

          <label htmlFor="avatar" className='flex items-center gap-3 cursor-pointer'>
            <input 
              type="file"
              id="avatar"
              accept='.png, .jpg, .jpeg'
              hidden
              onChange={(e) => setSelectedImage(e.target.files[0])}
            />
            <img
              src={
                selectedImg
                  ? URL.createObjectURL(selectedImg)
                  : assets.avatar_icon
              }
              alt="avatar"
              className={`w-12 h-12 ${selectedImg && 'rounded-full'}`}
            />
            Upload profile image
          </label>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            type="text"
            required
            placeholder='Your name'
            className='p-2 border border-gray-500 rounded-md focus:ring-2 focus:ring-violet-500'
          />

          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder='Write profile bio'
            rows={4}
            required
            className='p-2 border border-gray-500 rounded-md focus:ring-2 focus:ring-violet-500'
          />

          <button
            type='submit'
            className='bg-gradient-to-r from-purple-400 to-violet-600 text-white p-2 rounded-full text-lg'
          >
            Save
          </button>
        </form>

        <img
          className={`max-w-44 aspect-square rounded-full mx-10 max-sm:mt-10 ${selectedImg && 'rounded-full'}`}
          src={authUser.profilePic||assets.logo_icon}
          alt="profile"
        />
      </div>
    </div>
  );
};

export default ProfilePage;
