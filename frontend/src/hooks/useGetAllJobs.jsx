// hooks/useGetAllJobs.js
import { useEffect } from 'react';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { setAllJobs, setJobsError } from '@/redux/jobSlice';
import { JOB_API_END_POINT } from '@/utils/constant';

const useGetAllJobs = () => {
    const dispatch = useDispatch();

    useEffect(() => {
        const fetchAllJobs = async () => {
            try {
                const endpoint = `${JOB_API_END_POINT}/get?limit=100`;               
                const { data } = await axios.get(endpoint);
                if (data.success) {
                    dispatch(setAllJobs(data.jobs || []));
                    dispatch(setJobsError(false));
                } else {
                    console.error("Something went wrong while getting jobs");
                    dispatch(setJobsError(true));
                }
            } catch (error) {
                console.error("Error fetching all jobs:", error);
                dispatch(setJobsError(true));
            }
        };

        fetchAllJobs();
    }, [dispatch]);
};

export default useGetAllJobs;