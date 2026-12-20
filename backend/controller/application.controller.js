import path from "path";
import { Application } from "../models/application.model.js";
import { Job } from "../models/job.model.js";
import { Company } from "../models/company.model.js";

export const applyJob = async (req, res)=>{
    try {
        const userId = req.id;
        const jobId= req.params.id;
        if(!jobId){
            return res.status(400).json({
                message:"job id is required",
                success:false
            })
        }
        const existingApplication = await Application.findOne({job:jobId , applicant:userId});
        if(existingApplication){
            return res.status(400).json({
                message:"you already apply for this job",
                success:false
            })
        }
        const job = await Job.findById(jobId);
        if(!job){
            return res.status(400).json({
                message:"job not found",
                success:false
            })
        }
        const newApplication = await Application.create({
            job:jobId,
            applicant:userId
        })

        job.applications.push(newApplication);
        await job.save();
        return res.status(201).json({
            message:"application is successfuly",
            success:true
        })
    } catch (error) {
        console.error(error);
        if (!res.headersSent) {
            return res.status(500).json({
                message: "Failed to submit application, please try again",
                success: false
            })
        }
    }
}

export const getAppliedJobs = async (req,res)=>{
    try {
    const userId = req.id;
    const application = await Application.find({applicant:userId}).sort({createdAt:-1}).populate({
        path:"job",
        options:{sort:{createdAt:-1}},
        populate:{path:'company',options:{sort:{createdAt:-1}}}
    });

        if(!application){
            return res.status(400).json({
                message:"no applications",
                success:false
            })
        }

        return res.status(200).json({
            application,
            success:true
        })
    } catch (error) {
        console.error(error);
        if (!res.headersSent) {
            return res.status(500).json({
                message: "Failed to load your applications",
                success: false
            })
        }
    }
}

export const getAplicants = async (req,res)=>{
    try {
        const jobId = req.params.id;
        const job = await Job.findById(jobId).populate({
            path:'applications',
            options:{sort:{createdAt:-1}},
            populate:{path:'applicant'}
        });
        if(!job){
            return res.status(400).json({
                message:"job not found",
                success:false
            })
        }

        // Only the recruiter who owns the company that posted this job may see applicants
        const company = await Company.findById(job.created_by);
        if(!company || company.userId.toString() !== req.id){
            return res.status(403).json({
                message:"you are not allowed to view applicants for this job",
                success:false
            })
        }

        return res.status(200).json({
            job,
            success:true
        })
    } catch (error) {
        console.error(error);
        if (!res.headersSent) {
            return res.status(500).json({
                message: "Failed to load applicants",
                success: false
            })
        }
    }
}

export const updateStatus = async (req, res)=>{
    try {
        const {status} = req.body;
        const applicationId = req.params.id;
        if(!status){
            return res.status(400).json({
                message:"status is needed",
                success:false
            })
        }
        const application = await Application.findOne({_id:applicationId});
        if(!application){
            return res.status(400).json({
                message:"application not found",
                success:false
            })
        }

        // Only the recruiter who owns the company behind this job may change its status
        const job = await Job.findById(application.job);
        const company = job ? await Company.findById(job.created_by) : null;
        if(!company || company.userId.toString() !== req.id){
            return res.status(403).json({
                message:"you are not allowed to change this application",
                success:false
            })
        }

        application.status = status.toLowerCase();
        await application.save();
        return res.status(201).json({
            message:"status updated successfully",
            success:true
        })
    } catch (error) {
        console.error(error);
        if (!res.headersSent) {
            return res.status(500).json({
                message: "Failed to update status",
                success: false
            })
        }
    }
}
