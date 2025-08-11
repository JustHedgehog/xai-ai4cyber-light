package com.itti.api.api.service.analyse;

import com.itti.api.api.model.analyse.AnalysisDTO;
import com.itti.api.api.model.analyse.LocalAnalysisFormDTO;

import java.util.List;

public interface AnalysisService {

    AnalysisDTO localAnalyse(LocalAnalysisFormDTO localAnalysisFormDTO);
    AnalysisDTO getOne(String id);
    List<AnalysisDTO> getAll(String webName);

}
