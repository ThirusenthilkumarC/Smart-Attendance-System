import api from './api';

export const faceService = {
  registerFace: async (studentId, imageBase64) => {
    const res = await api.post('/face/register', {
      student_id: studentId,
      image: imageBase64,
    });
    return res.data;
  },

  recognizeFace: async (imageBase64, autoCheckIn = true) => {
    const res = await api.post('/face/recognize', {
      image: imageBase64,
      auto_check_in: autoCheckIn,
    });
    return res.data;
  },
};
