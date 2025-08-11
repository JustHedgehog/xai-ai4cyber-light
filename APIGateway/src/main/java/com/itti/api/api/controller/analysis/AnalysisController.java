package com.itti.api.api.controller.analysis;

import com.itti.api.api.model.analyse.AnalysisDTO;
import com.itti.api.api.model.analyse.LocalAnalysisFormDTO;
import com.itti.api.api.service.analyse.AnalysisService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("api/analysis")
public class AnalysisController {

    private final AnalysisService analysisService;

    @GetMapping("/{id}")
    public AnalysisDTO getOne(@PathVariable String id){
        return analysisService.getOne(id);
    }

    @GetMapping
    public List<AnalysisDTO> getAll(@RequestParam String webName){
        return analysisService.getAll(webName);
    }

    @PostMapping("/local")
    public AnalysisDTO localAnalysis(@RequestBody LocalAnalysisFormDTO localAnalysisFormDTO){
        return analysisService.localAnalyse(localAnalysisFormDTO);
    }

}
